package com.ivan.expensetracker;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

class DatabaseUrlEnvironmentPostProcessorTest {

    private final DatabaseUrlEnvironmentPostProcessor processor = new DatabaseUrlEnvironmentPostProcessor();

    @Test
    void shouldConvertNeonPooledUrlToDirectJdbcUrl() {
        Map<String, Object> properties = DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties(
                "postgresql://neondb_owner:s3cr%40t@ep-cool-name-123-pooler.eu-central-1.aws.neon.tech/neondb"
                        + "?sslmode=require&channel_binding=require");

        assertEquals("jdbc:postgresql://ep-cool-name-123.eu-central-1.aws.neon.tech/neondb?sslmode=require",
                properties.get("spring.datasource.url"));
        assertEquals("neondb_owner", properties.get("spring.datasource.username"));
        assertEquals("s3cr@t", properties.get("spring.datasource.password"));
    }

    @Test
    void shouldKeepPortAndWorkWithoutQuery() {
        Map<String, Object> properties = DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties(
                "postgres://expense_user:change_me_local@localhost:5433/expense_tracker");

        assertEquals("jdbc:postgresql://localhost:5433/expense_tracker", properties.get("spring.datasource.url"));
        assertEquals("expense_user", properties.get("spring.datasource.username"));
    }

    @Test
    void shouldOverrideDataSourcePropertiesWhenDatabaseUrlIsSet() {
        MockEnvironment environment = new MockEnvironment()
                .withProperty("spring.datasource.url", "jdbc:postgresql://localhost:5433/expense_tracker")
                .withProperty("DATABASE_URL", "postgresql://u:p@db.example.com/app?sslmode=require");

        processor.postProcessEnvironment(environment, null);

        assertEquals("jdbc:postgresql://db.example.com/app?sslmode=require",
                environment.getProperty("spring.datasource.url"));
        assertEquals("u", environment.getProperty("spring.datasource.username"));
        assertEquals("p", environment.getProperty("spring.datasource.password"));
    }

    @Test
    void shouldDoNothingWithoutDatabaseUrl() {
        MockEnvironment environment = new MockEnvironment();

        processor.postProcessEnvironment(environment, null);

        assertNull(environment.getPropertySources().get(DatabaseUrlEnvironmentPostProcessor.PROPERTY_SOURCE_NAME));
    }

    @Test
    void shouldRejectNonPostgresUrls() {
        assertThrows(IllegalArgumentException.class,
                () -> DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties("mysql://u:p@host/db"));
    }

    @Test
    void shouldAcceptQuotedValueAsWrittenByNeonCli() {
        Map<String, Object> properties = DatabaseUrlEnvironmentPostProcessor.toDataSourceProperties(
                "\"postgresql://u:p@ep-x-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require\"");

        assertEquals("jdbc:postgresql://ep-x.eu-central-1.aws.neon.tech/neondb?sslmode=require",
                properties.get("spring.datasource.url"));
    }
}
