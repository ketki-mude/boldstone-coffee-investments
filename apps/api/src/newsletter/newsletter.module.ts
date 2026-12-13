import { Body, Controller, HttpCode, Injectable, Module, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, MaxLength } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service.js';

class NewsletterDto {
  @IsEmail()
  @MaxLength(200)
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  source?: string;
}

/** Newsletter sign-ups are stored here and exported to Mailchimp from the admin. */
@Injectable()
export class NewsletterService {
  constructor(private readonly prisma: PrismaService) {}

  async signUp(emailRaw: string, source?: string): Promise<void> {
    const email = emailRaw.trim().toLowerCase();
    await this.prisma.newsletterSignup.upsert({
      where: { email },
      create: { email, source: source?.trim() || null },
      // Signing up again after unsubscribing turns it back on.
      update: { unsubscribedAt: null },
    });
  }
}

@ApiTags('Shop (B2C)')
@Controller('newsletter')
export class NewsletterController {
  constructor(private readonly newsletter: NewsletterService) {}

  @Post()
  @HttpCode(204)
  async signUp(@Body() body: NewsletterDto): Promise<void> {
    await this.newsletter.signUp(body.email, body.source);
  }
}

@Module({ controllers: [NewsletterController], providers: [NewsletterService] })
export class NewsletterModule {}
