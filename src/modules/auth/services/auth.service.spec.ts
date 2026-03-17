import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { HttpClientService } from '../../../common/http/http-client.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';

describe('AuthService', () => {
  let service: AuthService;
  let httpClient: jest.Mocked<HttpClientService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const mockHttpClient = {
      post: jest.fn(),
      get: jest.fn(),
    };
    const mockJwtService = {
      signAsync: jest.fn().mockResolvedValue('token-jwt-falso'),
    };
    const mockConfigService = {
      get: jest.fn((key: string) =>
        key === 'USER_SERVICE_URL' ? 'http://localhost:3001' : undefined,
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: HttpClientService, useValue: mockHttpClient },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    httpClient = module.get(HttpClientService) as jest.Mocked<HttpClientService>;
    jwtService = module.get(JwtService) as jest.Mocked<JwtService>;
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('crea usuario en user-service y devuelve un token JWT', async () => {
      const dto: RegisterDto = { email: 'test@test.com', password: 'password123' };
      const usuarioCreado = { id: 'uuid-1', email: dto.email };
      httpClient.post.mockResolvedValue(usuarioCreado);

      const resultado = await service.register(dto);

      expect(httpClient.post).toHaveBeenCalledWith(
        'http://localhost:3001/users',
        dto,
      );
      expect(jwtService.signAsync).toHaveBeenCalledWith({
        sub: usuarioCreado.id,
        email: usuarioCreado.email,
      });
      expect(resultado).toEqual({ accessToken: 'token-jwt-falso' });
    });
  });

  describe('login', () => {
    it('devuelve token cuando email y contraseña son correctos', async () => {
      const dto: LoginDto = { email: 'user@test.com', password: 'pass123' };
      const hashValido = await bcrypt.hash(dto.password, 10);
      const usuario = {
        id: 'uuid-2',
        email: dto.email,
        passwordHash: hashValido,
      };
      httpClient.get.mockResolvedValue(usuario);

      const resultado = await service.login(dto);

      expect(httpClient.get).toHaveBeenCalledWith(
        'http://localhost:3001/users/by-email',
        { params: { email: dto.email } },
      );
      expect(resultado).toEqual({ accessToken: 'token-jwt-falso' });
    });

    it('lanza UnauthorizedException cuando el usuario no existe', async () => {
      httpClient.get.mockResolvedValue(null);

      await expect(
        service.login({ email: 'noexiste@test.com', password: 'pass' }),
      ).rejects.toThrow(UnauthorizedException);
    });

    it('lanza UnauthorizedException cuando la contraseña es incorrecta', async () => {
      httpClient.get.mockResolvedValue({
        id: 'uuid-3',
        email: 'user@test.com',
        passwordHash: await bcrypt.hash('otra-pass', 10),
      });

      await expect(
        service.login({ email: 'user@test.com', password: 'contraseña-incorrecta' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });
});
