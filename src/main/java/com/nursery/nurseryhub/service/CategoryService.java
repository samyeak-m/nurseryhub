package com.nursery.nurseryhub.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nursery.nurseryhub.dto.CategoryDTO;
import com.nursery.nurseryhub.entity.Category;
import com.nursery.nurseryhub.repository.CategoryRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public List<CategoryDTO> findAll() {
        return categoryRepository.findByDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public CategoryDTO findById(Long id) {
        Category category = categoryRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Category not found"));
        return convertToDTO(category);
    }

    @Transactional
    public CategoryDTO create(CategoryDTO dto) {
        if (categoryRepository.existsByNameIgnoreCaseAndParentId(dto.getName(), dto.getParentId())) {
            throw new IllegalArgumentException("Category name already exists for this seller");
        }
        Category category = new Category();
        updateEntity(category, dto);
        category = categoryRepository.save(category);
        return convertToDTO(category);
    }

    @Transactional
    public CategoryDTO update(Long id, CategoryDTO dto) {
        Category category = categoryRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Category not found"));
        if (categoryRepository.existsByNameIgnoreCaseAndParentIdAndIdNot(dto.getName(), dto.getParentId(), id)) {
            throw new IllegalArgumentException("Category name already exists for this seller");
        }
        updateEntity(category, dto);
        category = categoryRepository.save(category);
        return convertToDTO(category);
    }

    @Transactional
    public void delete(Long id) {
        Category category = categoryRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Category not found"));
        category.setDisplay(false);
        categoryRepository.save(category);
    }

    private void updateEntity(Category entity, CategoryDTO dto) {
        entity.setName(dto.getName());
        entity.setDescription(dto.getDescription());
        entity.setImage(dto.getImage());
        entity.setParentId(dto.getParentId());
    }

    private CategoryDTO convertToDTO(Category entity) {
        CategoryDTO dto = new CategoryDTO();
        dto.setId(entity.getId());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        dto.setImage(entity.getImage());
        dto.setParentId(entity.getParentId());
        dto.setProductCount(entity.getProducts().size());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());

        return dto;
    }
}