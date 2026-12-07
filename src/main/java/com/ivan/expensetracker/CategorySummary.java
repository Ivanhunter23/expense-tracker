package com.ivan.expensetracker;

import java.math.BigDecimal;

/**
 * One row of the spending summary: how much was spent in a category
 * and how many expenses it contains.
 */
public record CategorySummary(
        Category category,
        BigDecimal total,
        long count
) {
}
