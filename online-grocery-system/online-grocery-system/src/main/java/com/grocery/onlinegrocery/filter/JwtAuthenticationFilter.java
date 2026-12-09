
package com.grocery.onlinegrocery.filter;

import com.grocery.onlinegrocery.service.CustomUserDetailsService;
import com.grocery.onlinegrocery.utility.JwtUtil;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private CustomUserDetailsService customUserDetailsService;

    // SKIP JWT FILTER FOR PUBLIC APIs AND OPTIONS REQUESTS
    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {

        String path = request.getServletPath();

        // CORS PREFLIGHT REQUESTS
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }

        // PUBLIC APIs
        return path.equals("/")
                || path.equals("/error")
                || path.startsWith("/api/auth/")
                || path.startsWith("/api/users/register")
                || path.startsWith("/api/users/login")
                || path.equals("/api/shops/approved")
                || path.startsWith("/api/shops/approved/")
                || path.equals("/api/shops/open")
                || path.startsWith("/api/shops/search")
                || path.startsWith("/api/shops/city/")
                || path.startsWith("/api/locations/active")
                || path.equals("/api/locations")
                || path.startsWith("/api/locations/city/")
                || path.startsWith("/api/product/fetch/")
                || path.startsWith("/api/product/shop/")
                || path.startsWith("/api/product/image/")
                || path.startsWith("/api/product/variant/product/")
                || path.startsWith("/api/product/detail/")
                || path.startsWith("/api/categories/")
                || path.startsWith("/api/reviews/")
                || path.startsWith("/uploads/");
    }

    // JWT AUTHENTICATION
    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        // NO TOKEN: CONTINUE REQUEST
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        try {

            String jwt = authHeader.substring(7);

            String email = jwtUtil.extractEmail(jwt);

            if (email != null &&
                    SecurityContextHolder.getContext().getAuthentication() == null) {

                UserDetails userDetails =
                        customUserDetailsService.loadUserByUsername(email);

                if (jwtUtil.validateToken(jwt, email)) {

                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities()
                            );

                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request)
                    );

                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);

                    System.out.println("JWT Authentication Success");
                }
            }

        } catch (Exception e) {

            System.out.println("JWT ERROR: " + e.getMessage());
        }

        filterChain.doFilter(request, response);
    }
}
