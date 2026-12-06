import os
import tempfile
from pathlib import Path

os.environ.setdefault(
    "DATABASE_PATH",
    str(Path(tempfile.mkdtemp(prefix="commentiq-tests-")) / "test.db"),
)
os.environ.setdefault("ALLOW_DEV_AUTH", "true")
# Keep tests isolated from a developer's real Clerk instance. Empty values win
# over load_dotenv(), which does not override existing environment variables.
os.environ["CLERK_JWKS_URL"] = ""
os.environ["CLERK_ISSUER"] = ""
