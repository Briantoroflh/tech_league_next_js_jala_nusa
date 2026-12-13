export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Lomba Tech League API",
    version: "1.0.0",
    description:
      "OpenAPI contract for the Lomba Tech League backend. Authentication endpoints are provided by Better Auth.",
  },
  servers: [{ url: "/" }],
  paths: {
    "/api/health": {
      get: {
        summary: "Check backend and service health",
        operationId: "getHealth",
        responses: {
          "200": {
            description: "All checked services are available.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
                example: {
                  status: "ok",
                  services: { database: "ok", objectStorage: "ok" },
                },
              },
            },
          },
          "503": {
            description: "At least one checked service is unavailable.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
                example: {
                  status: "unavailable",
                  services: { database: "ok", objectStorage: "unavailable" },
                },
              },
            },
          },
        },
      },
    },
    "/api/auth/sign-up/email": {
      post: {
        summary: "Create an account with email and password",
        description:
          "Creates the Better Auth account and synchronizes the submitted name, email, and optional profile fields to the application users table. The application role is assigned separately.",
        operationId: "signUpWithEmail",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EmailSignUpRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Account created and session established.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          "4XX": { $ref: "#/components/responses/AuthError" },
        },
      },
    },
    "/api/auth/sign-in/email": {
      post: {
        summary: "Sign in with email and password",
        operationId: "signInWithEmail",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EmailSignInRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Credentials accepted and session established.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          "4XX": { $ref: "#/components/responses/AuthError" },
        },
      },
    },
    "/api/auth/get-session": {
      get: {
        summary: "Get the current session",
        operationId: "getSession",
        responses: {
          "200": {
            description: "Current session, or null when no user is signed in.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SessionResponse" },
              },
            },
          },
        },
      },
    },
    "/api/auth/sign-out": {
      post: {
        summary: "Sign out the current session",
        operationId: "signOut",
        responses: {
          "200": {
            description: "Session signed out.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { success: { type: "boolean" } },
                  required: ["success"],
                },
              },
            },
          },
          "4XX": { $ref: "#/components/responses/AuthError" },
        },
      },
    },
  },
  components: {
    schemas: {
      HealthResponse: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["ok", "unavailable"] },
          services: {
            type: "object",
            properties: {
              database: { type: "string", enum: ["ok", "unavailable"] },
              objectStorage: { type: "string", enum: ["ok", "unavailable"] },
            },
            required: ["database", "objectStorage"],
          },
        },
        required: ["status", "services"],
      },
      EmailSignUpRequest: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string", format: "email" },
          password: { type: "string", format: "password" },
          phoneNumber: {
            type: "string",
            maxLength: 20,
            description: "Optional phone number.",
          },
          address: { type: "string", description: "Optional address." },
          gender: {
            type: "string",
            maxLength: 20,
            description: "Optional gender.",
          },
          age: {
            type: "integer",
            minimum: 0,
            maximum: 150,
            description: "Optional age in years.",
          },
          nik: {
            type: "string",
            pattern: "^\\d{16}$",
            description: "Optional 16-digit Indonesian identity number.",
          },
          photoUser: {
            type: "string",
            description: "Optional user photo URL or storage key.",
          },
        },
        required: ["name", "email", "password"],
      },
      EmailSignInRequest: {
        type: "object",
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string", format: "password" },
          rememberMe: { type: "boolean" },
          callbackURL: { type: "string", format: "uri" },
        },
        required: ["email", "password"],
      },
      AuthResponse: {
        type: "object",
        description:
          "Better Auth response containing the user and session; session cookies are set in response headers.",
        properties: {
          token: { type: "string", nullable: true },
          user: { type: "object", additionalProperties: true },
        },
        required: ["token", "user"],
      },
      SessionResponse: {
        type: "object",
        nullable: true,
        properties: {
          session: { type: "object", additionalProperties: true },
          user: { type: "object", additionalProperties: true },
        },
        required: ["session", "user"],
      },
    },
    responses: {
      AuthError: {
        description: "The authentication request could not be completed.",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                code: { type: "string" },
                message: { type: "string" },
              },
            },
          },
        },
      },
    },
  },
} as const;
