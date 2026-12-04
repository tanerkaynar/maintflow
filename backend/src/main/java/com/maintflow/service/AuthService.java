package com.maintflow.service;

import com.maintflow.dto.AuthResponse;
import com.maintflow.dto.LoginRequest;
import com.maintflow.dto.UserInfoResponse;
import com.maintflow.entity.User;
import com.maintflow.exception.ResourceNotFoundException;
import com.maintflow.repository.UserRepository;
import com.maintflow.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final JwtService jwtService;

    public AuthResponse login(LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email(), request.password())
        );

        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResourceNotFoundException("Kullanıcı bulunamadı."));

        String token = jwtService.generateToken(user);
        return new AuthResponse(token, toUserInfo(user));
    }

    public UserInfoResponse getCurrentUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("Kullanıcı bulunamadı."));
        return toUserInfo(user);
    }

    private UserInfoResponse toUserInfo(User user) {
        return new UserInfoResponse(user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }
}
