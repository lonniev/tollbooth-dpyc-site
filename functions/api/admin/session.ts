/// <reference path="../../env.d.ts" />
import { handleSession } from '../../../src/admin/handlers';

export const onRequest: PagesFunction = ({ request, env }) => handleSession(request, env);
