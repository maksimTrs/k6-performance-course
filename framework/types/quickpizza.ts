// Types for the QuickPizza API, written from quickpizza-openapi.yaml AND checked against real answers.
// Note: the spec says `id` for dough and ingredients; the server really sends `ID`.
// A type is a claim about the server. Check it against a real response once.

export interface Dough {
  ID: number;
  name: string;
  caloriesPerSlice: number;
}

export interface Ingredient {
  ID: number;
  name: string;
  caloriesPerSlice: number;
  vegetarian: boolean;
}

export interface Pizza {
  id: number;
  name: string;
  dough: Dough;
  ingredients: Ingredient[];
  tool: string;
}

export interface PizzaRecommendation {
  pizza: Pizza;
  calories: number;
  vegetarian: boolean;
}

/** Body of POST /api/pizza. Every field is optional; the server has defaults. */
export interface Restrictions {
  maxCaloriesPerSlice?: number;
  mustBeVegetarian?: boolean;
  excludedIngredients?: string[];
  excludedTools?: string[];
  maxNumberOfToppings?: number;
  minNumberOfToppings?: number;
  customName?: string;
}

export interface Rating {
  id: number;
  stars: 1 | 2 | 3 | 4 | 5;
  pizza_id: number;
}

export type NewRating = Omit<Rating, 'id'>;

export interface Credentials {
  username: string;
  password: string;
}

export interface RegisteredUser {
  id: number;
  username: string;
}

export interface TokenReply {
  token: string;
}
