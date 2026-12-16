
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { InternalServerErrorException } from '@nestjs/common';
import { randomBytes } from 'node:crypto';

import { IntegrationCryptoService } from './integration-crypto.service.js';

describe('IntegrationCryptoService', () => {
  let service: IntegrationCryptoService;
  let encryptionKey: string;

  beforeEach(() => {
    service = new IntegrationCryptoService();
    encryptionKey = randomBytes(32).toString('base64');
    process.env.INTEGRATION_ENCRYPTION_KEY = encryptionKey;
  });

  afterEach(() => {
    delete process.env.INTEGRATION_ENCRYPTION_KEY;
  });

  describe('encrypt', () => {
    it('should encrypt a value', () => {
      const secret = 'amoCRM-access-token';

      const encrypted = service.encrypt(secret);

      expect(encrypted).not.toBe(secret);
      expect(encrypted.split('.')).toHaveLength(3);
    });

    it('should produce different ciphertext for the same value', () => {
      const secret = 'amoCRM-access-token';

      const first = service.encrypt(secret);
      const second = service.encrypt(secret);

      expect(first).not.toBe(second);
    });

    it('should throw when encryption key is missing', () => {
      delete process.env.INTEGRATION_ENCRYPTION_KEY;

      expect(() => service.encrypt('secret')).toThrow(
        InternalServerErrorException,
      );
    });

    it('should throw when encryption key has invalid length', () => {
      process.env.INTEGRATION_ENCRYPTION_KEY = Buffer
        .from('short-key')
        .toString('base64');

      expect(() => service.encrypt('secret')).toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('decrypt', () => {
    it('should decrypt an encrypted value', () => {
      const secret = 'amoCRM-refresh-token';

      const encrypted = service.encrypt(secret);
      const decrypted = service.decrypt(encrypted);

      expect(decrypted).toBe(secret);
    });

    it('should decrypt an empty string', () => {
      const encrypted = service.encrypt('');
      const decrypted = service.decrypt(encrypted);

      expect(decrypted).toBe('');
    });

    it('should throw for invalid encrypted format', () => {
      expect(() => service.decrypt('invalid-value')).toThrow(
        InternalServerErrorException,
      );
    });

    it('should throw when decrypting with another key', () => {
      const encrypted = service.encrypt('secret');

      process.env.INTEGRATION_ENCRYPTION_KEY = randomBytes(32)
        .toString('base64');

      expect(() => service.decrypt(encrypted)).toThrow();
    });

    it('should throw when encrypted data is modified', () => {
      const encrypted = service.encrypt('secret');
      const [iv, authTag, ciphertext] = encrypted.split('.');

      const modifiedCiphertext =
        ciphertext.length > 0
          ? `${ciphertext.slice(0, -1)}${ciphertext.endsWith('A') ? 'B' : 'A'}`
          : 'YQ==';

      expect(() =>
        service.decrypt(`${iv}.${authTag}.${modifiedCiphertext}`),
      ).toThrow();
    });
  });
});
