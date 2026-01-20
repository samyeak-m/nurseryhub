package com.nursery.nurseryhub.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.nursery.nurseryhub.entity.Category;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {
    List<Category> findByDisplayTrue();

    Optional<Category> findByIdAndDisplayTrue(Long id);

    @Query("SELECT COUNT(c) > 0 FROM Category c WHERE LOWER(c.name) = LOWER(:name) AND c.parentId = :parentId")
    boolean existsByNameIgnoreCaseAndParentId(@Param("name") String name, @Param("parentId") Long parentId);

    @Query("SELECT COUNT(c) > 0 FROM Category c WHERE LOWER(c.name) = LOWER(:name) AND c.parentId = :parentId AND c.id != :id")
    boolean existsByNameIgnoreCaseAndParentIdAndIdNot(@Param("name") String name, @Param("parentId") Long parentId,
            @Param("id") Long id);
}