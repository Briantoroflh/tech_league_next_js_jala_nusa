"use client";

import SwaggerUI from "swagger-ui-react";

export default function ApiDocsPage() {
  return (
    <main className="min-h-screen bg-white text-gray-900 [color-scheme:light]">
      <SwaggerUI url="/api/openapi" docExpansion="list" deepLinking />
    </main>
  );
}
