
package com.grocery.onlinegrocery.config;

import com.grocery.onlinegrocery.filter.JwtAuthenticationFilter;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import org.springframework.http.HttpMethod;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;

import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;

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
@EnableMethodSecurity
public class SecurityConfig {

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))

            .csrf(csrf -> csrf.disable())

            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )

            .authorizeHttpRequests(auth -> auth

                // CORS Preflight
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()

                // Public APIs
                .requestMatchers(
                    "/",
                    "/error",
                    "/api/auth/**",
                    "/api/users/register",
                    "/api/users/register/**",
                    "/api/users/login",
                    "/api/users/login/**",

                    // Shops
                    "/api/shops/approved",
                    "/api/shops/approved/**",
                    "/api/shops/open",
                    "/api/shops/search/**",
                    "/api/shops/city/**",

                    // Locations
                    "/api/locations",
                    "/api/locations/active",
                    "/api/locations/active/**",
                    "/api/locations/city/**",

                    // Products
                    "/api/product/fetch/**",
                    "/api/product/shop/**",
                    "/api/product/image/**",
                    "/api/product/variant/product/**",
                    "/api/product/detail/**",
                    "/api/products/**",

                    // Categories
                    "/api/categories",
                    "/api/categories/**",

                    // Reviews
                    "/api/reviews/**",

                    // Uploaded files
                    "/uploads/**"
                ).permitAll()

                // Protected APIs
                .anyRequest().authenticated()
            )

            .addFilterBefore(
                jwtAuthenticationFilter,
                UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {

        CorsConfiguration configuration = new CorsConfiguration();

        // Allowed Frontend URLs
        configuration.setAllowedOrigins(List.of(
            "https://online-grocery-shopping-system-2uh9247fi.vercel.app",
            "https://online-grocery-shopping-system-9zvs1wkh6.vercel.app",
            "https://online-grocery-shopping-system.vercel.app",
            "https://online-grocery-shopping-system-g0bokkfmr.vercel.app",
            "https://online-grocery-shopping-system-dwqj5elwt.vercel.app",
            "https://online-grocery-shopping-system-qpstrn58h.vercel.app"
        ));

        // Allowed HTTP Methods
        configuration.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "DELETE",
            "PATCH",
            "OPTIONS"
        ));

        // Allowed Headers
        configuration.setAllowedHeaders(List.of("*"));

        // Exposed Headers
        configuration.setExposedHeaders(List.of(
            "Authorization"
        ));

        // Credentials
        configuration.setAllowCredentials(true);

        // Cache Preflight
        configuration.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/**", configuration);

        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration) throws Exception {

        return configuration.getAuthenticationManager();
    }
}
