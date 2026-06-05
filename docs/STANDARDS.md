# Coding Standards

Standards enforced by `copilot-instructions.md` and the ESLint/TypeScript configuration.

## TypeScript

### Strict Mode

All projects use TypeScript strict mode plus:
- `noUncheckedIndexedAccess` — array/object index access returns `T | undefined`
- `exactOptionalPropertyTypes` — `{ a?: string }` ≠ `{ a: string | undefined }`
- `noImplicitOverride` — `override` keyword required on overriding methods

### No `any`

```typescript
// ❌ Forbidden
const data: any = fetch('/api');
function process(input: any): any { ... }

// ✅ Use explicit types or generics
const data: UserResponse = await fetchUser(id);
function process<T extends BaseInput>(input: T): ProcessResult<T> { ... }
```

If `any` is truly necessary, justify it in a comment:
```typescript
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const legacyData: any = thirdPartyLib.getData(); // third-party lib has no types
```

### No `!` non-null assertions without justification

```typescript
// ❌ Breaks in DI containers — gives undefined
class MyService {
  @Inject() private db!: Database;
}

// ✅ Keep defaults or use definite assignment with explanation
class MyService {
  private db: Database;
  constructor(db: Database) { this.db = db; }
}
```

### Error Handling

```typescript
// ❌ Bare catch
try { ... } catch (e: any) { console.error(e); }

// ✅ Typed error handling
type Result<T, E = Error> = { ok: true; value: T } | { ok: false; error: E };

try { ... } catch (error) {
  if (error instanceof DatabaseError) { ... }
  throw error; // re-throw unknown errors
}
```

## Naming Conventions

| Element | Convention | Example |
|---------|-----------|---------|
| Variables | `camelCase` | `userId`, `isActive` |
| Functions | `camelCase` | `createUser()`, `findById()` |
| Classes | `PascalCase` | `UserService`, `DatabaseError` |
| Types/Interfaces | `PascalCase` | `UserResponse`, `CreateUserInput` |
| Enums | `PascalCase` | `UserRole`, `HttpStatus` |
| Constants | `SCREAMING_SNAKE_CASE` | `MAX_RETRIES`, `DEFAULT_TIMEOUT` |
| Files | `kebab-case` | `user-service.ts`, `auth-middleware.ts` |
| React components | `PascalCase` file | `UserCard.tsx` |

## Imports

```typescript
// ❌ Deep relative paths
import { UserService } from '../../../services/user-service';

// ✅ Absolute path aliases from tsconfig.json
import { UserService } from '@services/user-service';
```

## Async

```typescript
// ❌ Raw Promise chains
fetchUser(id).then(user => fetchPosts(user.id)).catch(e => console.error(e));

// ✅ async/await with error handling
try {
  const user = await fetchUser(id);
  const posts = await fetchPosts(user.id);
} catch (error) {
  logger.error('Failed to fetch user posts', { userId: id, error });
  throw error;
}

// ❌ Promise.all without error handling
const [users, posts] = await Promise.all([fetchUsers(), fetchPosts()]);

// ✅ Promise.all with error handling
const results = await Promise.allSettled([fetchUsers(), fetchPosts()]);
const [usersResult, postsResult] = results;
if (usersResult.status === 'rejected') { ... }
```

## Logging

```typescript
// ❌ Raw console.log in production
console.log('User created:', user);

// ❌ Logging PII
logger.info('Login attempt', { email: user.email, password: req.body.password });

// ✅ Structured logging, no PII
logger.info('User created', { userId: user.id, tenantId: user.tenantId });
```

## Testing

- Jest for unit and integration tests
- Playwright for E2E
- ≥80% branch coverage on business logic
- AAA pattern: Arrange → Act → Assert
- No `any` in test code
- Deterministic: mock `Date`, `Math.random()`, all external services

## Comments

Only comment when WHY is non-obvious:

```typescript
// ❌ Narrates what the code does
// Get the user by ID
const user = await userRepo.findById(id);

// ✅ Explains a hidden constraint
// Retry up to 3 times — the upstream service has a known 1-2% transient failure rate
const result = await retry(() => callUpstream(payload), { attempts: 3 });
```

Never write multi-line docstring blocks. One short line maximum.
