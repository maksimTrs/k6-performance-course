package com.slowshop;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

@SpringBootApplication
@ConfigurationPropertiesScan
public class SlowShopApplication {
    public static void main(String[] args) {
        SpringApplication.run(SlowShopApplication.class, args);
    }
}
