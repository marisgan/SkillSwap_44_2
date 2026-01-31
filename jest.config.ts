import type { Config } from '@jest/types';

const config: Config.InitialOptions = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: 'tsconfig.test.json',
      },
    ],
  },
  
  moduleNameMapper: {
    // Для CSS/SCSS модулей - используйте правильный паттерн
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    // Для изображений
    '\\.(jpg|jpeg|png|gif|webp|svg)$': '<rootDir>/__mocks__/fileMock.js',
  },
  
  setupFilesAfterEnv: ['<rootDir>/src/setupTests.ts'],
  
  testMatch: [
    '<rootDir>/src/**/*.{test,spec}.{ts,tsx}',
  ],
  
  verbose: true,
};

export default config;