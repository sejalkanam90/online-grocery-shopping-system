
@Bean
public CorsConfigurationSource corsConfigurationSource() {

    CorsConfiguration configuration = new CorsConfiguration();

    configuration.setAllowedOrigins(List.of(
        "https://online-grocery-shopping-system-9zvs1wkh6.vercel.app",
        "https://online-grocery-shopping-system.vercel.app",
        "https://online-grocery-shopping-system-g0bokkfmr.vercel.app",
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
