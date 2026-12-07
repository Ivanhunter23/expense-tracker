package com.ivan.expensetracker;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface ExpenseRepository extends JpaRepository<Expense, Long> {
    List<Expense> findByCategory(Category category);

    @Query("""
            SELECT new com.ivan.expensetracker.CategorySummary(
                       e.category, SUM(e.amount), COUNT(e))
            FROM Expense e
            GROUP BY e.category
            ORDER BY SUM(e.amount) DESC
            """)
    List<CategorySummary> summarizeByCategory();
}
