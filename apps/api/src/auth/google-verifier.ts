import { Injectable, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';

export const GOOGLE_VERIFIER = Symbol('GOOGLE_VERIFIER');

export interface GoogleIdentity {
  /** Google's stable account id. */
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

export interface GoogleVerifier {
  /** Checks the ID token Google gave the browser: signature, expiry, issuer and that it was made for our app. */
  verify(idToken: string): Promise<GoogleIdentity>;
}

/**
 * Verifies "Sign in with Google" ID tokens on the server. The browser only ever sends us
 * Google's signed token; we never see or store a Google password.
 */
@Injectable()
export class GoogleIdTokenVerifier implements GoogleVerifier {
  private readonly client = new OAuth2Client();

  constructor(private readonly clientId = process.env.GOOGLE_CLIENT_ID) {}

  async verify(idToken: string): Promise<GoogleIdentity> {
    if (!this.clientId) throw new ServiceUnavailableException('Google sign-in is not set up yet.');
    let payload;
    try {
      const ticket = await this.client.verifyIdToken({ idToken, audience: this.clientId });
      payload = ticket.getPayload();
    } catch {
      throw new UnauthorizedException('Google sign-in could not be checked. Please try again.');
    }
    if (!payload?.sub || !payload.email) {
      throw new UnauthorizedException('Google did not share an email address for this account.');
    }
    return {
      sub: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: payload.email_verified === true,
      ...(payload.name ? { name: payload.name } : {}),
    };
  }
}
