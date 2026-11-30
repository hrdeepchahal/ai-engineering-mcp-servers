import { QUERY_RULES } from './query-rules.js';
import { SCHEMA_RULES } from './schema-rules.js';
import { PERFORMANCE_RULES } from './performance-rules.js';

export const DB_PRO_RULES = `
=============================================
DATABASE PRO ARCHITECT MASTER RULES
=============================================

${QUERY_RULES}

${SCHEMA_RULES}

${PERFORMANCE_RULES}
`.trim();
