/// <reference path="../../env.d.ts" />
import { handleAliases } from '../../../src/admin/handlers';

export const onRequest: PagesFunction = ({ request, env }) => handleAliases(request, env);
