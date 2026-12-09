
package com.grocery.onlinegrocery.config;

import com.grocery.onlinegrocery.filter.JwtAuthenticationFilter;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;

import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    // PASSWORD ENCODER
    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    // CORS CONFIGURATION
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        configuration.setAllowedOrigins(List.of(
            "https://online-grocery-shopping-system-g0bokkfmr.vercel.app",
            "https://online-grocery-shopping-system.vercel.app",
            "https://online-grocery-shopping-system-dwqj5elwt.vercel.app",
            "https://online-grocery-shopping-system-qpstrn58h.vercel.app"
        ));

        configuration.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "DELETE",
            "PATCH",
            "OPTIONS"
        ));

        configuration.setAllowedHeaders(List.of("*"));

        configuration.setExposedHeaders(List.of(
            "Authorization"
        ));

        configuration.setAllowCredentials(true);

        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    // SPRING SECURITY
    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http) throws Exception {

        http

            .csrf(AbstractHttpConfigurer::disable)

            // ENABLE CORS
            .cors(Customizer.withDefaults())

            // STATELESS SESSION
            .sessionManagement(session ->
                session.sessionCreationPolicy(
                    SessionCreationPolicy.STATELESS
                )
            )

            .authorizeHttpRequests(auth -> auth

                // ALLOW CORS PREFLIGHT REQUESTS
                .requestMatchers(
                    HttpMethod.OPTIONS,
                    "/**"
                ).permitAll()

                // PUBLIC APIs
                .requestMatchers(
                    "/api/auth/**",
                    "/api/shops/approved",
                    "/api/shops/open",
                    "/api/shops/search",
                    "/api/shops/city/**",
                    "/api/locations/active",
                    "/api/locations",
                    "/api/locations/city/**",
                    "/uploads/**",
                    "/api/product/fetch/**",
                    "/api/product/shop/**",
                    "/api/product/image/**",
                    "/api/product/variant/product/**",
                    "/api/product/detail/**",
                    "/api/categories/**",
                    "/api/reviews/**"
                ).permitAll()

                // SHOP REGISTER
                .requestMatchers(
                    "/api/shops/register"
                ).authenticated()

                // SHOP OWNER + ADMIN
                .requestMatchers(
                    "/api/shops/update-my-shop",
                    "/api/shops/update-details/**",
                    "/api/shops/*/upload-image",
                    "/api/shops/*/toggle-status",
                    "/api/orders/shop/**",
                    "/api/orders/available-delivery-boys",
                    "/api/orders/*/status",
                    "/api/orders/*/assign-delivery",
                    "/api/shop-wallet/**",
                    "/api/locations/request"
                ).hasAnyRole("SHOP", "ADMIN")

                // PRODUCT MANAGEMENT
                .requestMatchers(
                    "/api/product/add",
                    "/api/product/update/**",
                    "/api/product/delete",
                    "/api/product/variant/**"
                ).hasAnyRole("SHOP", "ADMIN")

                // ADMIN ONLY
                .requestMatchers(
                    "/api/admin/**",
                    "/api/orders/all",
                    "/api/locations/admin/**"
                ).hasRole("ADMIN")

                // DELIVERY + SHOP + ADMIN
                .requestMatchers(
                    "/api/delivery/requests/**",
                    "/api/delivery/request",
                    "/api/delivery/my-shops/**",
                    "/api/delivery/available"
                ).hasAnyRole("DELIVERY", "SHOP", "ADMIN")

                // DELIVERY + ADMIN
                .requestMatchers(
                    "/api/orders/delivery/**",
                    "/api/delivery/check/**",
                    "/api/delivery/persons/**"
                ).hasAnyRole("DELIVERY", "ADMIN")

                // CUSTOMER APIs
                .requestMatchers(
                    "/api/orders/user/**",
                    "/api/orders/my-orders",
                    "/api/orders/*/place",
                    "/api/orders/*/cancel/**",
                    "/api/orders/search",
                    "/api/orders/*",
                    "/api/cart/**",
                    "/api/addresses/**",
                    "/api/ai/**"
                ).hasAnyRole("CUSTOMER", "ADMIN")

                // WALLET
                .requestMatchers(
                    "/api/wallet/**"
                ).hasAnyRole("SHOP", "CUSTOMER", "ADMIN")

                // COMMON
                .requestMatchers(
                    "/api/users/me"
                ).authenticated()

                // OTHER APIs
                .requestMatchers(
                    "/",
                    "/error"
                ).permitAll()

                // ALL OTHER REQUESTS
                .anyRequest().authenticated()
            )

            // JWT AUTHENTICATION FILTER
            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
