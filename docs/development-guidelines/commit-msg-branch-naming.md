# Commit Message and Branch Naming Conventions

Hello Team,

To enhance our workflow, we should adopt a clear commit message and branch naming convention. Instead of bundling everything into a single commit, splitting changes into multiple commits will make it easier to locate specific changes or debug issues in the future. This practice improves both efficiency and collaboration.

## Commit Message Format

```text
<type>(<optional scope>): <description>

[optional body]

[optional footer]
```

**Types:**

- **feat**: A new feature
- **fix**: A bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, missing semi-colons, etc.)
- **refactor**: Code changes that neither fix a bug nor add a feature
- **perf**: Performance improvements
- **test**: Adding or correcting tests
- **build**: Changes to the build system or dependencies
- **ci**: Changes to CI configuration files and scripts
- **chore**: Miscellaneous tasks

**Examples:**

- `feat: add user authentication module`
- `fix(auth): resolve login issue with OAuth`
- `docs: update API documentation for new endpoints`
- `style: format code according to ESLint rules`
- `refactor(core): restructure project directories`
- `perf: optimize image loading time`
- `test: add unit tests for user service`
- `build: update webpack configuration`
- `ci: integrate Travis CI for automated testing`
- `chore: update .gitignore to exclude logs`

## Branch Naming Convention

To maintain consistency across the team, we should follow a similar naming convention for our branches. For example:

```text
<type>/<short-description>
```

**Examples:**

- `feat/user-auth`
- `fix/oauth-login-issue`
- `docs/swagger-api-docs`
- `chore/update-gitignore`

Please share any thoughts or suggestions in a new PR if you have additional ideas.

For more detailed guidelines, refer to the [Commit Message Convention](https://gist.github.com/qoomon/5dfcdf8eec66a051ecd85625518cfd13).
