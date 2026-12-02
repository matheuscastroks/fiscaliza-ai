// Testes de componentes (renderização real com Testing Library). Os testes de lógica
// continuam em `node --test` (tests/*.test.cjs); este executor só roda tests/components.
module.exports = {
  preset: 'jest-expo',
  setupFiles: ['<rootDir>/tests/components/setup.ts'],
  moduleDirectories: ['node_modules', '<rootDir>/node_modules'],
  roots: ['<rootDir>/tests/components'],
  testMatch: ['**/*.test.tsx'],
  // A primeira renderização de cada arquivo carrega o preset do Expo e passa de 5 s com a máquina ocupada.
  testTimeout: 15000,
  moduleNameMapper: {
    '^@/shared/(.*)$': '<rootDir>/../shared/$1',
    '^@/(.*)$': '<rootDir>/$1',
  },
};
