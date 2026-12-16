import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from 'node:crypto';

@Injectable()
export class IntegrationCryptoService {
  private getKey(): Buffer {
    const encodedKey = process.env.INTEGRATION_ENCRYPTION_KEY;

    if (!encodedKey) {
      throw new InternalServerErrorException(
        'Integration encryption key is not configured',
      );
    }

    const key = Buffer.from(encodedKey, 'base64');

    if (key.length !== 32) {
      throw new InternalServerErrorException(
        'Integration encryption key must be 32 bytes',
      );
    }

    return key;
  }

  encrypt(value: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(
      'aes-256-gcm',
      this.getKey(),
      iv,
    );

    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);

    const authTag = cipher.getAuthTag();

    return [
      iv.toString('base64'),
      authTag.toString('base64'),
      encrypted.toString('base64'),
    ].join('.');
  }

  
  decrypt(value: string): string {
    const parts = value.split('.');

    if (
      parts.length !== 3 ||
      !parts[0] ||
      !parts[1] ||
      parts[2] === undefined
    ) {
      throw new InternalServerErrorException(
        'Invalid encrypted integration secret',
      );
    }

    const [ivEncoded, authTagEncoded, encryptedEncoded] = parts;

    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.getKey(),
      Buffer.from(ivEncoded, 'base64'),
    );

    decipher.setAuthTag(Buffer.from(authTagEncoded, 'base64'));

    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedEncoded, 'base64')),
      decipher.final(),
    ]);

    return decrypted.toString('utf8');
  }

}