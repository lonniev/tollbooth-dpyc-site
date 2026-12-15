/// <reference path="../../env.d.ts" />
import { handleDestinations } from '../../../src/admin/handlers';

export const onRequestGet: PagesFunction = ({ request, env }) => handleDestinations(request, env);
