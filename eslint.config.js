import { base } from "@pedo/config/eslint";

export default [...base, { ignores: ["**/dist/**", "**/generated/**", "**/.turbo/**", "**/node_modules/**"] }];
