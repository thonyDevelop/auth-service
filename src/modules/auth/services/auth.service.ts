import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { HttpClientService } from '../../../common/http/http-client.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';

@Injectable()
export class AuthService {
  private readonly userServiceUrl: string;

  constructor(
    private readonly httpClient: HttpClientService,
    private readonly jwtService: JwtService,
    configService: ConfigService,
  ) {
    this.userServiceUrl = configService.get<string>('USER_SERVICE_URL')!;
  }

  async register(dto: RegisterDto) {
    const user = await this.httpClient.post<{ id: string; email: string }>(
      `${this.userServiceUrl}/users`,
      dto,
    );

    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);

    return { accessToken };
  }

  async login(dto: LoginDto) {
    const user = await this.httpClient.get<{
      id: string;
      email: string;
      passwordHash: string;
    }>(`${this.userServiceUrl}/users/by-email`, {
      params: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const payload = { sub: user.id, email: user.email };
    const accessToken = await this.jwtService.signAsync(payload);

    return { accessToken };
  }
}

