# REST API Design Guideline

## 1. Organize APIs Around Resources

- Use **nouns** in URIs to represent resources, not verbs.
  - **Good**: `/customers`, `/orders`
  - **Avoid**: `/create-order`, `/tickets/create-ticket`
- **Avoid deeply nested URIs**. Use query parameters to filter related resources
  instead of chaining multiple relationships in URIs:
  - **Better**: `/orders?customer=1` (to filter orders for a specific customer).
  - **Avoid**: `/customers/1/orders`.

## 2. Simplify URI Structures

- Centralize resource-specific logic under one URI:
  - `/orders` to manage orders as a collection.
  - `/orders/1` to manage individual orders.
- Use **query parameters** for filtering, sorting, and pagination:
  - `/orders?customer=1&page=2&limit=10&sort=created_at`.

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
GET /orders              # Retrieve a list of all orders
GET /orders/1            # Retrieve details of a specific order by ID
```

### POST

Endpoints for creating resources. Shortest paths are listed first.

```http
POST /orders              # Create a new order
POST /orders/1            # Add information or perform an action related to a specific order
```

### PUT

Endpoints for completely updating resources. Shortest paths are listed first.

```http
PUT /orders              # Bulk update or replace all orders
PUT /orders/1            # Replace a specific order
```

### PATCH

Endpoints for partially updating resources. Shortest paths are listed first.

```http
PATCH /orders              # Partially update all orders
PATCH /orders/1            # Partially update a specific order
```

### DELETE

Endpoints for deleting resources. Shortest paths are listed first.

```http
DELETE /orders              # Delete all orders
DELETE /orders/1            # Delete a specific order
```

## 4. Define Operations with HTTP Methods

| **Resource**         | **POST**              | **GET**                                                             | **PUT**                           | **PATCH**                   | **DELETE**           |
| -------------------- | --------------------- | ------------------------------------------------------------------- | --------------------------------- | --------------------------- | -------------------- |
| `/customers`         | Create a new customer | Retrieve all customers                                              | Bulk update all customers         | N/A                         | Remove all customers |
| `/customers/1`       | N/A                   | Retrieve details for customer 1                                     | Update details for customer 1     | Partially update customer 1 | Remove customer 1    |
| `/orders`            | Create a new order    | Retrieve all orders or filtered orders (e.g., `/orders?customer=1`) | Bulk update all orders            | N/A                         | Remove all orders    |
| `/orders/1`          | N/A                   | Retrieve details for order 1                                        | Update order 1 (replace entirely) | Partially update order 1    | Remove order 1       |
| `/orders?customer=1` | N/A                   | Retrieve all orders for customer 1                                  | N/A                               | N/A                         | N/A                  |

## 5. Adhere to HTTP Semantics

- Return **appropriate status codes**:
  - `200 OK`, `201 Created`, `204 No Content`, `400 Bad Request`,
    `404 Not Found`, `500 Internal Server Error`.
- Use **HTTP headers** to convey metadata (e.g., `Location` header for newly
  created resources).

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
POST /orders
Content-Type: application/json

{
  "product_id": 123,
  "quantity": 2
}
```

Response:

```http
HTTP/1.1 201 Created
Location: /api/v1/orders/456
Content-Type: application/json
Content-Length: 52

{
  "id": 456,
  "status": "created"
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

- Provide **consistent error responses** with clear messages and error codes:
  - Example: `{ "error": "Invalid input", "code": 400 }`.
- Implement **versioning** to manage breaking changes:
  - URI-based: `/api/v1/orders`

## 9. Documentation and Discoverability

- Offer **comprehensive documentation** using OpenAPI/Swagger, detailing:
  - Endpoints, query parameters, request bodies, and example responses.

## 10. Optimize Performance

- Use **caching** for frequently accessed resources.
- Implement **pagination** and batching for large datasets:
  - Example: `/orders?page=1&limit=10`.

## 11. Prioritize Security

- Use **HTTPS** for all API communications to protect data in transit, except
  development environment.
- Validate and sanitize all inputs to prevent security vulnerabilities like SQL
  injection.
- Adhere RBAC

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
  Location: /api/v1/orders/12345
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
clients. For instance, an "order" resource can appear as a single entity to the
client, even if it involves multiple tables or data sources behind the scenes.
This abstraction ensures that clients are not exposed to the complexities of
your internal implementation.

Consistent naming conventions are crucial for creating predictable and
user-friendly APIs. Use plural nouns for collections (e.g., `/customers` for all
customers) and hierarchical paths for specific items (e.g., `/customers/5` for a
customer with ID 5). Organizing resources into logical hierarchies helps make
the API easier to understand and use. However, avoid overly complex or deeply
nested paths, such as `/customers/1/orders/99/products`. These structures can be
challenging to maintain and inflexible if resource relationships change in the
future. Instead, use simpler paths, such as `/orders?customer=1`, to allow
clients to filter or query related resources dynamically.

To improve efficiency, avoid "chatty" APIs that require clients to make numerous
small requests to gather all necessary data. Instead, consider combining related
information into larger resources that can be retrieved in a single request. For
example, an API could return an order along with its associated items and
customer details in one response. However, be mindful of the trade-off: fetching
too much data can increase response latency and bandwidth costs. Strive to
balance the need for fewer requests with the risk of overloading responses with
unnecessary data.

In some cases, our API may need to perform operations that don't directly map to
a specific resource, such as calculations or other function-like tasks. For
these scenarios, you can create pseudo-resources that act as endpoints for such
operations. For instance, a GET request to `/add?operand1=99&operand2=1` could
return a calculated result of `100`. However, use this approach sparingly, as it
diverges from the typical RESTful pattern of working with resources.

The key to effective API design is simplicity, flexibility, and abstraction.
Organize resources logically, reduce unnecessary complexity, and focus on
providing an intuitive experience for clients. This approach not only ensures
that your API is easy to use but also makes it resilient to changes and scalable
over time.

All the best!
