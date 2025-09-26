# REST API Design Guideline

## 1. Organize APIs Around Resources

- Use **nouns** in URIs to represent resources, not verbs.
  - **Good**: `/users`, `/products`, `/clients`
  - **Avoid**: `/create-user`, `/get-products`
- **Avoid deeply nested URIs**. Use query parameters to filter related resources
  instead of chaining multiple relationships in URIs:
  - **Better**: `/clients?search=john&status=active` (to filter clients).
  - **Avoid**: `/users/1/clients`.

## 2. Simplify URI Structures

- Centralize resource-specific logic under one URI:
  - `/users` to manage users as a collection.
  - `/users/1` to manage individual users.
- Use **query parameters** for filtering, sorting, and pagination:
  - `/clients?search=john&page=1&limit=10&status=active`.

## 3. Method Hierarchy

This documentation outlines the sequence and structure of API endpoints for each
HTTP method. The endpoints are organized with two key principles:

1. **Shortest Path Priority:** Endpoints with shorter paths are listed first,
   followed by longer paths.
2. **Logical Method Hierarchy:** HTTP methods are arranged in order of typical
   usage patterns (e.g., GET, POST, PUT, PATCH, DELETE). This structure improves
   clarity, usability, and maintainability while aligning with industry best
   practices.

Besides having a well-defined **method hierarchy** with shorter paths listed
first is important for several reasons:

1. **Clarity and Readability**: Organizing endpoints from general to specific
   makes it easier for developers to understand and navigate the API structure.
2. **Logical Progression**: Following a consistent sequence helps developers
   quickly identify which endpoints to use based on the scope of their
   operations.
3. **Scalability**: A structured approach ensures the API remains manageable and
   easy to extend as new features or resources are added.
4. **Best Practices**: Adhering to a clear and logical hierarchy aligns with
   industry standards, promoting consistency and reducing onboarding time for
   new developers.
5. **Error Reduction**: Developers are less likely to misinterpret endpoints,
   which minimizes mistakes during implementation.

This systematic organization streamlines API usability and improves the overall
development experience.

### GET

Endpoints for retrieving resources. Shortest paths are listed first.

```http
GET /users               # Retrieve a list of all users
GET /users/:id           # Retrieve details of a specific user by ID
GET /products            # Retrieve a list of all products
GET /products/:id        # Retrieve details of a specific product by ID
```

### POST

Endpoints for creating resources. Shortest paths are listed first.

```http
POST /users              # Create a new user
POST /clients            # Create a new client
POST /contacts           # Create a new contact form submission
```

### PUT

Endpoints for completely updating resources. Shortest paths are listed first.

```http
PUT /users/:id           # Replace a specific user (rarely used)
PUT /products/:id        # Replace a specific product
```

### PATCH

Endpoints for partially updating resources. Shortest paths are listed first.

```http
PATCH /users/details     # Partially update user details
PATCH /clients/:id       # Partially update a specific client
```

### DELETE

Endpoints for deleting resources. Shortest paths are listed first.

```http
DELETE /cookies          # Delete all cookies
DELETE /clients/:id      # Delete a specific client
```

## 4. Define Operations with HTTP Methods

| **Resource**    | **POST**             | **GET**                                                                      | **PUT**                           | **PATCH**                | **DELETE**          |
| --------------- | -------------------- | ---------------------------------------------------------------------------- | --------------------------------- | ------------------------ | ------------------- |
| `/users`        | Create a new user    | Retrieve all users                                                           | Bulk update all users             | N/A                      | Remove all users    |
| `/users/:id`    | N/A                  | Retrieve details for user by ID                                              | Update details for user           | Partially update user    | Remove user         |
| `/clients`      | Create a new client  | Retrieve all clients or filtered clients (e.g., `/clients?search=john`)      | Bulk update all clients           | N/A                      | Remove all clients  |
| `/clients/:id`  | N/A                  | Retrieve details for client by ID                                            | Update client (replace entirely)  | Partially update client  | Remove client       |
| `/products`     | Create a new product | Retrieve all products or filtered products (e.g., `/products?status=active`) | Bulk update all products          | N/A                      | Remove all products |
| `/products/:id` | N/A                  | Retrieve details for product by ID                                           | Update product (replace entirely) | Partially update product | Remove product      |

## 5. Adhere to HTTP Semantics

- Return **appropriate status codes**:
  - `200 OK`, `201 Created`, `400 Bad Request`, `404 Not Found`,
    `500 Internal Server Error`.
- Use **ServiceResponse** pattern for consistent response structure:

  ```typescript
  interface ServiceResponse {
    status: number;
    message?: string;
    meta?: {
      pagination?: {
        page: number;
        limit: number;
      };
    };
    [key: string]: any; // Resource data (users, clients, etc.)
  }
  ```

## 6. Using HTTP Headers to Convey Metadata in REST APIs

HTTP headers are a crucial part of RESTful communication. They allow metadata to
be transmitted alongside the request or response without including it in the
body or URL. Here's how and why you should use them:

### Metadata Headers that we don't give attention

| **Header**      | **Purpose**                                                                                 | **Example**                                          |
| --------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| `Location`      | Indicates the URI of a newly created resource (typically used in `201 Created` responses).  | `Location: /orders/123`                              |
| `ETag`          | Provides a unique identifier for a specific version of the resource, useful for caching.    | `ETag: "3f80f-1b6-3e1cb03b"`                         |
| `Cache-Control` | Controls caching behavior for a resource.                                                   | `Cache-Control: no-cache, no-store, must-revalidate` |
| `Retry-After`   | Tells the client how long to wait before retrying after a `429 Too Many Requests` response. | `Retry-After: 120`                                   |

**Use Location Header for Newly Created Resources**:

When a `POST` request creates a new resource, include the resource’s URI in the
`Location` header of the response.

Request:

```http
POST /clients
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com"
}
```

Response:

```http
HTTP/1.1 201 Created
Content-Type: application/json

{
  "message": "Client Created Successfully!",
  "status": 201,
  "client": {
    "id": "64abc123def456789",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com"
  }
}
```

**Caching with Headers**:

Use caching headers like `Cache-Control`, `ETag`, and `Last-Modified` to improve
performance.

```http
Cache-Control: max-age=3600
ETag: "abc123"
```

## 7. Stateless Interactions

- Make each request **self-contained**, with all necessary information included
  (e.g., in headers, query parameters, or the body).
- Avoid reliance on server-side sessions to ensure scalability.

## 8. Error Handling and Versioning

- Provide **consistent error responses** using ServiceResponse pattern:
  - Example: `{ "status": 400, "message": "Invalid input data" }`.
- Implement **versioning** to manage breaking changes:
  - URI-based: `/api/v1/users` (when needed)

## 9. Documentation and Discoverability

- Offer **comprehensive documentation** using Hono OpenAPI with Scalar UI:
  - Available at `/docs` endpoint with interactive documentation.
  - Endpoints, query parameters, request bodies, and example responses.

## 10. Optimize Performance

- Use **caching** for frequently accessed resources.
- Implement **pagination** and batching for large datasets:
  - Example: `/clients?page=1&limit=10&search=john`.

## 11. Prioritize Security

- Use **HTTPS** for all API communications to protect data in transit, except
  development environment.
- Validate and sanitize all inputs using **Zod schemas** to prevent security
  vulnerabilities.
- Implement **Role-Based Access Control (RBAC)** using `authenticateUser`
  middleware:

  ```typescript
  authenticateUser({
    roles: [RoleEnum.ADMIN, RoleEnum.SUPER_ADMIN],
  });
  ```

## 12. Our take on HATEOAS

We are not a big fan of HATEOAS and we never try to reach Level 3 of Web API
Maturity Level definer by Leonard Richardson. In practice, majority web APIS
fall somewhere around level 2, so it should be plenty for us too.

In 2008, Leonard Richardson proposed the following maturity model for web APIs:

- Level 0: Define one URI, and all operations are POST requests to this URI.
- Level 1: Create separate URIs for individual resources.
- Level 2: Use HTTP methods to define operations on resources.
- Level 3: Use hypermedia (HATEOAS).

## 13. Asynchronous Operations

If a `POST`, `PUT`, `PATCH`, or `DELETE` operation requires significant
processing time, consider making it asynchronous to avoid high latency for the
client.

### Response for Asynchronous Requests

- Return **HTTP 202 (Accepted)** to indicate the request was received and is
  being processed.
- Include a `Location` header in the response with the URI of a status endpoint
  where the client can check the progress:

  ```http
  HTTP/1.1 202 Accepted
  Location: /api/v1/status/12345
  ```

### Status Endpoint

- Provide an endpoint (`/api/status/12345`) for clients to monitor the progress,
  generally by Polling.
- A `GET` request to the status endpoint should return:
  - The **current status** of the operation (e.g., `"IN_PROGRESS"`,
    `"COMPLETED"`, `"CANCELLED"`).
  - Optionally, additional metadata such as:
    - Estimated time to completion.
    - A link to cancel the operation:

      ```json
      {
        "status": "IN_PROGRESS",
        "link": {
          "rel": "CANCEL",
          "method": "DELETE",
          "href": "/api/status/12345"
        }
      }
      ```

### Completion and New Resource Creation upon Async Operation

- If the operation creates a new resource, return **HTTP 303 (See Other)** after
  completion.
- Include the URI of the new resource in the `Location` header:

  ```http
  HTTP/1.1 303 See Other
  Location: /api/v1/users/64abc123def456789
  ```

### Why Use This Approach

- Allows the server to process long-running operations without blocking the
  client.
- Enables the client to monitor progress or take actions like canceling the
  operation.
- For implementation details, explore the **Asynchronous Request-Reply Pattern**
  and resources like _"Providing asynchronous support for long-running
  requests."_

## 14. Bottom Lines

When designing REST APIs, focus on representing business resources rather than
directly reflecting database structures. Resources should abstract the internal
implementation details, providing a cohesive and intuitive interface for
clients. For instance, a "user" resource can appear as a single entity to the
client, even if it involves multiple collections or data sources behind the
scenes. This abstraction ensures that clients are not exposed to the
complexities of your internal implementation.

Consistent naming conventions are crucial for creating predictable and
user-friendly APIs. Use plural nouns for collections (e.g., `/users` for all
users) and hierarchical paths for specific items (e.g.,
`/users/64abc123def456789` for a user with ID). Organizing resources into
logical hierarchies helps make the API easier to understand and use. However,
avoid overly complex or deeply nested paths, such as
`/users/1/clients/99/details`. These structures can be challenging to maintain
and inflexible if resource relationships change in the future. Instead, use
simpler paths, such as `/clients?search=john&status=active`, to allow clients to
filter or query related resources dynamically.

To improve efficiency, avoid "chatty" APIs that require clients to make numerous
small requests to gather all necessary data. Instead, consider combining related
information into larger resources that can be retrieved in a single request. For
example, an API could return a client along with its associated details in one
response using MongoDB population. However, be mindful of the trade-off:
fetching too much data can increase response latency and bandwidth costs. Strive
to balance the need for fewer requests with the risk of overloading responses
with unnecessary data.

In some cases, our API may need to perform operations that don't directly map to
a specific resource, such as authentication flows or contact form submissions.
For these scenarios, you can create pseudo-resources that act as endpoints for
such operations. For instance, a POST request to `/auth/signin` or `/contacts`
for form submissions. However, use this approach sparingly, as it diverges from
the typical RESTful pattern of working with resources.

The key to effective API design is simplicity, flexibility, and abstraction.
Organize resources logically, reduce unnecessary complexity, and focus on
providing an intuitive experience for clients. This approach not only ensures
that your API is easy to use but also makes it resilient to changes and scalable
over time.

All the best!
