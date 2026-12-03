import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  Timestamp,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import {
  deleteObject,
  getMetadata,
  ref,
  uploadBytes,
} from "firebase/storage";

const projectId = "demo-kritika-portfolio";
const firestoreRules = await readFile(
  new URL("../firestore.rules", import.meta.url),
  "utf8",
);
const storageRules = await readFile(
  new URL("../storage.rules", import.meta.url),
  "utf8",
);
const adminUidMatch = firestoreRules.match(
  /request\.auth\.uid == "([^"]+)"/,
);
const storageAdminUidMatch = storageRules.match(
  /request\.auth\.uid == "([^"]+)"/,
);

if (
  !adminUidMatch ||
  !storageAdminUidMatch ||
  adminUidMatch[1] === "REPLACE_WITH_ADMIN_UID" ||
  adminUidMatch[1] !== storageAdminUidMatch[1]
) {
  throw new Error(
    "Set the same Firebase administrator UID in both security rules files first.",
  );
}

const adminUid = adminUidMatch[1];
let testEnvironment;

function portfolioItem(overrides = {}) {
  const timestamp = Timestamp.now();
  return {
    type: "project",
    title: "Test entry",
    summary: "A test-only portfolio entry.",
    published: false,
    sortOrder: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
    ...overrides,
  };
}

async function seedPortfolioItems(items) {
  await testEnvironment.withSecurityRulesDisabled(async (context) => {
    const database = context.firestore();
    await Promise.all(
      Object.entries(items).map(([id, item]) =>
        setDoc(doc(database, "portfolioItems", id), item),
      ),
    );
  });
}

before(async () => {
  testEnvironment = await initializeTestEnvironment({
    projectId,
    firestore: { rules: firestoreRules },
    storage: { rules: storageRules },
  });
});

after(async () => {
  await testEnvironment.cleanup();
});

test("public visitors can read published entries but not drafts", async () => {
  await seedPortfolioItems({
    published: portfolioItem({ published: true }),
    draft: portfolioItem(),
  });
  const database = testEnvironment.unauthenticatedContext().firestore();

  await assertSucceeds(getDoc(doc(database, "portfolioItems", "published")));
  await assertFails(getDoc(doc(database, "portfolioItems", "draft")));
  await assertFails(
    getDoc(doc(database, "portfolioItems", "missing")),
  );
});

test("only the configured admin can create, edit, or delete entries", async () => {
  await seedPortfolioItems({ existing: portfolioItem() });
  const visitorDatabase = testEnvironment
    .authenticatedContext("non-admin")
    .firestore();

  await assertFails(
    setDoc(
      doc(visitorDatabase, "portfolioItems", "visitor-entry"),
      portfolioItem({ published: true }),
    ),
  );
  await assertFails(
    updateDoc(doc(visitorDatabase, "portfolioItems", "existing"), {
      published: true,
    }),
  );
  await assertFails(deleteDoc(doc(visitorDatabase, "portfolioItems", "existing")));

  const adminDatabase = testEnvironment
    .authenticatedContext(adminUid)
    .firestore();
  const newEntry = portfolioItem({ published: true });

  await assertSucceeds(
    setDoc(doc(adminDatabase, "portfolioItems", "admin-entry"), newEntry),
  );
  await assertSucceeds(
    updateDoc(doc(adminDatabase, "portfolioItems", "admin-entry"), {
      title: "Updated test entry",
      updatedAt: Timestamp.now(),
    }),
  );
  await assertSucceeds(
    deleteDoc(doc(adminDatabase, "portfolioItems", "admin-entry")),
  );
  await assertSucceeds(
    setDoc(doc(adminDatabase, "portfolioItems", "server-time"), {
      ...portfolioItem(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }),
  );
});

test("admin entries must use the allowed schema and preserve creation time", async () => {
  const adminDatabase = testEnvironment
    .authenticatedContext(adminUid)
    .firestore();
  const invalidType = portfolioItem({ type: "unknown" });
  const createdEntry = portfolioItem();

  await assertFails(
    setDoc(doc(adminDatabase, "portfolioItems", "invalid-type"), invalidType),
  );
  await assertSucceeds(
    setDoc(
      doc(adminDatabase, "portfolioItems", "participation"),
      portfolioItem({ type: "participation" }),
    ),
  );
  await assertSucceeds(
    setDoc(
      doc(adminDatabase, "portfolioItems", "case-study"),
      portfolioItem({ type: "case-study" }),
    ),
  );
  await assertFails(
    setDoc(
      doc(adminDatabase, "portfolioItems", "unexpected-field"),
      portfolioItem({ unexpected: "not allowed" }),
    ),
  );
  await assertFails(
    setDoc(
      doc(adminDatabase, "portfolioItems", "insecure-link"),
      portfolioItem({ link: "http://example.test" }),
    ),
  );
  await assertSucceeds(
    setDoc(
      doc(adminDatabase, "portfolioItems", "secure-link"),
      portfolioItem({ link: "https://example.test" }),
    ),
  );
  await assertSucceeds(
    setDoc(doc(adminDatabase, "portfolioItems", "created-time"), createdEntry),
  );
  await assertFails(
    updateDoc(doc(adminDatabase, "portfolioItems", "created-time"), {
      createdAt: Timestamp.fromMillis(0),
    }),
  );
});

test("public file access follows published status and uploads remain admin-only", async () => {
  await seedPortfolioItems({
    published: portfolioItem({ published: true }),
    draft: portfolioItem(),
  });

  const adminStorage = testEnvironment.authenticatedContext(adminUid).storage();
  const visitorStorage = testEnvironment
    .unauthenticatedContext()
    .storage();
  const imageMetadata = { contentType: "image/jpeg" };
  const publishedRef = ref(adminStorage, "portfolio/published/image.jpg");
  const draftRef = ref(adminStorage, "portfolio/draft/image.jpg");
  const image = new Uint8Array([0xff, 0xd8, 0xff]);

  await assertSucceeds(uploadBytes(publishedRef, image, imageMetadata));
  await assertSucceeds(uploadBytes(draftRef, image, imageMetadata));
  await assertSucceeds(
    getMetadata(ref(visitorStorage, "portfolio/published/image.jpg")),
  );
  await assertFails(
    getMetadata(ref(visitorStorage, "portfolio/draft/image.jpg")),
  );
  await assertFails(
    uploadBytes(
      ref(visitorStorage, "portfolio/visitor/image.jpg"),
      image,
      imageMetadata,
    ),
  );
  await assertFails(
    deleteObject(ref(visitorStorage, "portfolio/published/image.jpg")),
  );
  await assertSucceeds(deleteObject(publishedRef));
  await assertSucceeds(deleteObject(draftRef));

  const oversizedFile = new Uint8Array(10 * 1024 * 1024);
  await assertFails(
    uploadBytes(
      ref(adminStorage, "portfolio/published/too-large.jpg"),
      oversizedFile,
      imageMetadata,
    ),
  );
});
