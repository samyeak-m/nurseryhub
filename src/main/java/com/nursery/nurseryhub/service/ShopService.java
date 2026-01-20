package com.nursery.nurseryhub.service;

import java.util.List;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.nursery.nurseryhub.dto.ShopDTO;
import com.nursery.nurseryhub.entity.Shop;
import com.nursery.nurseryhub.entity.User;
import com.nursery.nurseryhub.enums.BusinessModel;
import com.nursery.nurseryhub.repository.ShopRepository;
import com.nursery.nurseryhub.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ShopService {

    private final ShopRepository shopRepository;
    private final UserRepository userRepository;
    private final AesGcmCryptoService aesGcmCryptoService;
    private final ObjectMapper objectMapper;

    public List<ShopDTO> findAll() {
        return shopRepository.findByDisplayTrue().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public ShopDTO findById(Long id) {
        Shop shop = shopRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Shop not found"));
        return convertToDTO(shop);
    }

    public List<ShopDTO> findByOwnerId(Long ownerId) {
        return shopRepository.findByOwnerIdAndDisplayTrue(ownerId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public List<ShopDTO> findByBusinessModel(BusinessModel businessModel) {
        return shopRepository.findByBusinessModelAndDisplayTrue(businessModel).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional
    public ShopDTO create(ShopDTO dto) {
        Shop shop = new Shop();
        updateEntity(shop, dto);
        shop = shopRepository.save(shop);
        return convertToDTO(shop);
    }

    @Transactional
    public ShopDTO update(Long id, ShopDTO dto) {
        Shop shop = shopRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Shop not found"));
        updateEntity(shop, dto);
        shop = shopRepository.save(shop);
        return convertToDTO(shop);
    }

    @Transactional
    public void delete(Long id) {
        Shop shop = shopRepository.findByIdAndDisplayTrue(id)
                .orElseThrow(() -> new RuntimeException("Shop not found"));
        shop.setDisplay(false);
        shopRepository.save(shop);
    }

    private void updateEntity(Shop entity, ShopDTO dto) {
        entity.setName(dto.getName());
        entity.setDescription(dto.getDescription());
        if (dto.getImage() != null) {
            entity.setImage(dto.getImage());
        }
        if (dto.getQrcode() != null) {
            entity.setQrcode(dto.getQrcode());
        }
        entity.setPhone(dto.getPhone());
        entity.setEmail(dto.getEmail());
        entity.setAddress(dto.getAddress());
        entity.setLatitude(dto.getLatitude());
        entity.setLongitude(dto.getLongitude());
        entity.setBusinessModel(dto.getBusinessModel());

        if (dto.getOwnerId() != null) {
            User owner = userRepository.findById(dto.getOwnerId())
                    .orElseThrow(() -> new RuntimeException("Owner not found"));
            entity.setOwner(owner);
        }
    }

    private ShopDTO convertToDTO(Shop entity) {
        ShopDTO dto = new ShopDTO();
        dto.setId(entity.getId());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        dto.setImage(entity.getImage());
        dto.setQrcode(entity.getQrcode());
        dto.setPhone(entity.getPhone());
        dto.setEmail(entity.getEmail());
        dto.setAddress(entity.getAddress());
        dto.setLatitude(entity.getLatitude());
        dto.setLongitude(entity.getLongitude());
        dto.setRating(entity.getRating());
        dto.setReviewCount(entity.getReviewCount());
        dto.setBusinessModel(entity.getBusinessModel());
        dto.setOwnerId(entity.getOwner().getId());
        dto.setOwnerName(entity.getOwner().getFullName());
        dto.setProductCount(entity.getProducts().size());
        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}