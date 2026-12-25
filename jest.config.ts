export default {
	moduleFileExtensions: ['js', 'ts', 'json'],
	transform: {
		'^.+\\.[jt]s$': [
			'ts-jest',
			{ tsconfig: { rootDir: '.', allowJs: true, types: ['jest', 'node'] } }
		]
	},
	// Published as ES modules only, which Jest cannot load untransformed.
	transformIgnorePatterns: ['/node_modules/(?!@noble/hashes/)']
};
