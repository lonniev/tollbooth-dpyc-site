/// <reference path="../../env.d.ts" />
import { handleSettings } from '../../../src/admin/handlers';

export const onRequestGet: PagesFunction = ({ request, env }) => handleSettings(request, env);
