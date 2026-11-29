// grpc-lab: the pizza order tracker. A local gRPC target for lessons 11.2 and 11.3.
// It has unary, server-streaming, client-streaming and bidirectional calls, server reflection,
// and errors that carry structured details (google.rpc.BadRequest, ErrorInfo, RetryInfo and a custom type).
package main

import (
	"context"
	"fmt"
	"io"
	"log"
	"net"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"google.golang.org/genproto/googleapis/rpc/errdetails"
	"google.golang.org/grpc"
	"google.golang.org/grpc/codes"
	"google.golang.org/grpc/reflection"
	"google.golang.org/grpc/status"
	"google.golang.org/protobuf/protoadapt"
	"google.golang.org/protobuf/types/known/durationpb"

	pb "grpclab/trackerpb"
)

const maxOrders = 100_000 // bounded, so a long test cannot fill the memory

type server struct {
	pb.UnimplementedTrackerServer
	mu     sync.RWMutex
	orders map[string]*pb.Order
	ids    []string
	nextID atomic.Int64
}

func newServer() *server {
	s := &server{orders: map[string]*pb.Order{}}
	// One order every script can rely on.
	s.orders["demo"] = &pb.Order{Id: "demo", Customer: "course", Pizza: "Margherita", Quantity: 1, Status: pb.Status_BAKING}
	return s
}

// PlaceOrder validates the request. Each kind of failure shows a different error detail.
func (s *server) PlaceOrder(_ context.Context, req *pb.PlaceOrderRequest) (*pb.Order, error) {
	var violations []*errdetails.BadRequest_FieldViolation
	if strings.TrimSpace(req.GetCustomer()) == "" {
		violations = append(violations, &errdetails.BadRequest_FieldViolation{Field: "customer", Description: "customer must not be empty"})
	}
	if strings.TrimSpace(req.GetPizza()) == "" {
		violations = append(violations, &errdetails.BadRequest_FieldViolation{Field: "pizza", Description: "pizza must not be empty"})
	}
	if req.GetQuantity() < 1 {
		violations = append(violations, &errdetails.BadRequest_FieldViolation{Field: "quantity", Description: "quantity must be at least 1"})
	}
	if len(violations) > 0 {
		return nil, withDetails(codes.InvalidArgument, "order is not valid",
			&errdetails.BadRequest{FieldViolations: violations})
	}

	// More than 20 pizzas in one order: the kitchen says "slow down" and tells you when to retry.
	if req.GetQuantity() > 20 {
		return nil, withDetails(codes.ResourceExhausted, "kitchen is at capacity",
			&errdetails.ErrorInfo{Reason: "KITCHEN_AT_CAPACITY", Domain: "tracker.k6course.local",
				Metadata: map[string]string{"max_quantity": "20", "requested": fmt.Sprint(req.GetQuantity())}},
			&errdetails.RetryInfo{RetryDelay: durationpb.New(2 * time.Second)})
	}

	// A pizza we do not sell: a CUSTOM detail type from our own proto file.
	if strings.EqualFold(req.GetPizza(), "pineapple") {
		return nil, withDetails(codes.FailedPrecondition, "pizza is not on the menu",
			&pb.OrderProblem{Problem: "NOT_ON_MENU", Suggestions: []string{"Margherita", "Funghi", "Diavola"}})
	}

	id := fmt.Sprintf("ord-%d", s.nextID.Add(1))
	order := &pb.Order{Id: id, Customer: req.GetCustomer(), Pizza: req.GetPizza(), Quantity: req.GetQuantity(), Status: pb.Status_RECEIVED}
	s.mu.Lock()
	s.orders[id] = order
	s.ids = append(s.ids, id)
	if len(s.ids) > maxOrders {
		delete(s.orders, s.ids[0])
		s.ids = s.ids[1:]
	}
	s.mu.Unlock()
	return order, nil
}

func (s *server) find(id string) (*pb.Order, error) {
	s.mu.RLock()
	order, ok := s.orders[id]
	s.mu.RUnlock()
	if !ok {
		return nil, withDetails(codes.NotFound, fmt.Sprintf("order %q not found", id),
			&errdetails.ErrorInfo{Reason: "ORDER_NOT_FOUND", Domain: "tracker.k6course.local", Metadata: map[string]string{"order_id": id}})
	}
	return order, nil
}

func (s *server) GetOrder(_ context.Context, req *pb.GetOrderRequest) (*pb.Order, error) {
	return s.find(req.GetId())
}

// TrackOrder sends one update per status, then ends the stream.
func (s *server) TrackOrder(req *pb.GetOrderRequest, stream grpc.ServerStreamingServer[pb.StatusUpdate]) error {
	if _, err := s.find(req.GetId()); err != nil {
		return err
	}
	interval := time.Duration(req.GetIntervalMs()) * time.Millisecond
	if interval <= 0 {
		interval = 200 * time.Millisecond
	}
	if interval > 5*time.Second {
		interval = 5 * time.Second
	}
	steps := []pb.Status{pb.Status_RECEIVED, pb.Status_PREPARING, pb.Status_BAKING, pb.Status_OUT_FOR_DELIVERY, pb.Status_DELIVERED}
	for i, st := range steps {
		if err := stream.Send(&pb.StatusUpdate{OrderId: req.GetId(), Status: st, Step: int32(i + 1), TotalSteps: int32(len(steps))}); err != nil {
			return err
		}
		if i < len(steps)-1 {
			select {
			case <-stream.Context().Done():
				return stream.Context().Err()
			case <-time.After(interval):
			}
		}
	}
	return nil
}

// UploadRatings reads ratings until the client says "end", then answers once.
func (s *server) UploadRatings(stream grpc.ClientStreamingServer[pb.Rating, pb.RatingSummary]) error {
	var count, sum int32
	for {
		rating, err := stream.Recv()
		if err == io.EOF {
			avg := 0.0
			if count > 0 {
				avg = float64(sum) / float64(count)
			}
			return stream.SendAndClose(&pb.RatingSummary{Count: count, Average: avg})
		}
		if err != nil {
			return err
		}
		if rating.GetStars() < 1 || rating.GetStars() > 5 {
			return withDetails(codes.InvalidArgument, "rating is not valid",
				&errdetails.BadRequest{FieldViolations: []*errdetails.BadRequest_FieldViolation{
					{Field: "stars", Description: "stars must be between 1 and 5"}}})
		}
		count++
		sum += rating.GetStars()
	}
}

// Chat answers every message with an echo from the kitchen.
func (s *server) Chat(stream grpc.BidiStreamingServer[pb.ChatMessage, pb.ChatMessage]) error {
	for {
		msg, err := stream.Recv()
		if err == io.EOF {
			return nil
		}
		if err != nil {
			return err
		}
		reply := &pb.ChatMessage{From: "kitchen", Text: "got: " + msg.GetText(), SentAtMs: msg.GetSentAtMs()}
		if err := stream.Send(reply); err != nil {
			return err
		}
	}
}

func withDetails(code codes.Code, msg string, details ...protoadapt.MessageV1) error {
	st, err := status.New(code, msg).WithDetails(details...)
	if err != nil {
		return status.Error(code, msg) // still a correct error, only without the details
	}
	return st.Err()
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "18210"
	}
	lis, err := net.Listen("tcp", "0.0.0.0:"+port)
	if err != nil {
		log.Fatalf("listen: %v", err)
	}
	grpcServer := grpc.NewServer()
	pb.RegisterTrackerServer(grpcServer, newServer())
	// Reflection lets a client ASK the server for its API, so k6 needs no .proto file.
	// Many production servers switch this off. REFLECTION=off shows what that looks like.
	if os.Getenv("REFLECTION") != "off" {
		reflection.Register(grpcServer)
	}
	log.Printf("grpc-lab listening on :%s (plaintext, reflection %v)", port, os.Getenv("REFLECTION") != "off")
	if err := grpcServer.Serve(lis); err != nil {
		log.Fatalf("serve: %v", err)
	}
}
