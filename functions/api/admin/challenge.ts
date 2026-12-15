/// <reference path="../../env.d.ts" />
import { handleChallenge } from '../../../src/admin/handlers';

export const onRequestGet: PagesFunction = ({ request, env }) => handleChallenge(request, env);
