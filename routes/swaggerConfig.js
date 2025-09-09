import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const options = {
  definition: {openapi: "3.0.0", info: {title: "ESN API Documentation", version: "2.0.0", description: "API documentation for FSE-SB2", },
    servers: [
        { url: "http://localhost:3000", description: "Development server",},
        {url: "https://fses25b2-1231.onrender.com", description: "Production server",},
      ],
      components: {
        securitySchemes: {bearerAuth: {type: "http", scheme: "bearer", bearerFormat: "JWT",},
        },
      },
      security: [{ bearerAuth: [] }],
  },
  apis: ["./routes/*.js"],
};

const swaggerSpec = swaggerJsdoc(options);

const setupSwagger = (app) => {
    app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));
    console.log("Swagger Docs available at /api-docs");
  };

export default setupSwagger;
