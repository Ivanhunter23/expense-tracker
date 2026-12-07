package com.ivan.expensetracker;

import org.springframework.boot.EnvironmentPostProcessor;
import org.springframework.boot.SpringApplication;
import org.springframework.core.Ordered;
import org.springframework.core.env.ConfigurableEnvironment;
import org.springframework.core.env.MapPropertySource;

import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Lets the app be configured with a single {@code DATABASE_URL} such as
 * {@code postgresql://user:secret@ep-name-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require},
 * the format that Neon, Render and most hosts hand out.
 * <p>
 * The JDBC driver cannot read that format, so before the application context starts
 * this class splits it into {@code spring.datasource.url}, {@code username} and
 * {@code password}. If {@code DATABASE_URL} is not set, nothing changes and the
 * separate {@code DB_URL} / {@code DB_USERNAME} / {@code DB_PASSWORD} variables are used.
 */
public class DatabaseUrlEnvironmentPostProcessor implements EnvironmentPostProcessor, Ordered {

    static final String PROPERTY_SOURCE_NAME = "databaseUrl";

    @Override
    public void postProcessEnvironment(ConfigurableEnvironment environment, SpringApplication application) {
        String databaseUrl = environment.getProperty("DATABASE_URL");
        if (databaseUrl == null || databaseUrl.isBlank()) {
            return;
        }
        environment.getPropertySources()
                .addFirst(new MapPropertySource(PROPERTY_SOURCE_NAME, toDataSourceProperties(databaseUrl)));
    }

    static Map<String, Object> toDataSourceProperties(String databaseUrl) {
        URI uri = URI.create(stripQuotes(databaseUrl.trim()));
        String scheme = uri.getScheme();
        if (!"postgres".equals(scheme) && !"postgresql".equals(scheme)) {
            throw new IllegalArgumentException("DATABASE_URL must start with postgresql://");
        }

        // Neon's pooled host ends in "-pooler". Flyway migrations need a direct
        // connection, which is the same host without that suffix.
        String host = uri.getHost().replace("-pooler.", ".");
        String port = uri.getPort() == -1 ? "" : ":" + uri.getPort();

        StringBuilder jdbcUrl = new StringBuilder("jdbc:postgresql://")
                .append(host).append(port).append(uri.getRawPath());
        String query = keepDriverParameters(uri.getRawQuery());
        if (!query.isEmpty()) {
            jdbcUrl.append('?').append(query);
        }

        Map<String, Object> properties = new LinkedHashMap<>();
        properties.put("spring.datasource.url", jdbcUrl.toString());

        String userInfo = uri.getRawUserInfo();
        if (userInfo != null) {
            String[] parts = userInfo.split(":", 2);
            properties.put("spring.datasource.username", decode(parts[0]));
            if (parts.length == 2) {
                properties.put("spring.datasource.password", decode(parts[1]));
            }
        }
        return properties;
    }

    /** Drops libpq-only options (such as channel_binding) that the JDBC driver does not know. */
    private static String keepDriverParameters(String rawQuery) {
        if (rawQuery == null || rawQuery.isEmpty()) {
            return "";
        }
        return Arrays.stream(rawQuery.split("&"))
                .filter(parameter -> !parameter.startsWith("channel_binding="))
                .collect(Collectors.joining("&"));
    }

    /** Tools such as `neon init` write DATABASE_URL="..."; the .env loader keeps the quotes. */
    private static String stripQuotes(String value) {
        if (value.length() >= 2
                && (value.startsWith("\"") && value.endsWith("\"")
                || value.startsWith("'") && value.endsWith("'"))) {
            return value.substring(1, value.length() - 1);
        }
        return value;
    }

    private static String decode(String value) {
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    /** Run after .env and application.properties have been loaded. */
    @Override
    public int getOrder() {
        return Ordered.LOWEST_PRECEDENCE;
    }
}
