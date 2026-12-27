// Sentry v11 collects request bodies, headers, AI inputs/outputs and more by
// default. This is a BYOK app that handles users' API keys, so every category
// is switched off explicitly. Shared by the server, edge and browser configs.
export const DATA_COLLECTION = {
  userInfo: false,
  cookies: false,
  httpHeaders: { request: false, response: false },
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
};
