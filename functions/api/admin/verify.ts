/// <reference path="../../env.d.ts" />
import { handleVerify } from '../../../src/admin/handlers';

export const onRequestPost: PagesFunction = ({ request, env }) => handleVerify(request, env);
