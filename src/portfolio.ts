import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type Unsubscribe,
} from "firebase/firestore";
import { requireFirestore } from "./firebase-firestore";

export const portfolioItemTypes = [
  "project",
  "certificate",
  "achievement",
  "case-study",
  "participation",
  "hackathon",
  "workshop",
  "internship",
  "education",
  "skill",
] as const;

export type PortfolioItemType = (typeof portfolioItemTypes)[number];

export type PortfolioItem = {
  id: string;
  type: PortfolioItemType;
  title: string;
  summary: string;
  published: boolean;
  sortOrder: number;
  imagePath?: string;
  link?: string;
  date?: string;
  organization?: string;
  technologies?: string[];
};

export type PortfolioItemInput = {
  type: PortfolioItemType;
  title: string;
  summary: string;
  published: boolean;
  sortOrder: number;
  date?: string;
  organization?: string;
  link?: string;
  technologies?: string[];
};

function isPortfolioItemType(value: unknown): value is PortfolioItemType {
  return (
    typeof value === "string" &&
    portfolioItemTypes.some((itemType) => itemType === value)
  );
}

function optionalString(data: DocumentData, key: string): string | undefined {
  const value: unknown = data[key];
  if (value === undefined) return undefined;
  if (typeof value !== "string") {
    throw new Error(`Portfolio item field "${key}" must be a string.`);
  }
  return value;
}

function optionalHttpsUrl(data: DocumentData): string | undefined {
  const value = optionalString(data, "link");
  if (value === undefined) return undefined;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("Portfolio item link must be a valid HTTPS URL.");
  }
  if (url.protocol !== "https:") {
    throw new Error("Portfolio item link must use HTTPS.");
  }

  return value;
}

export function parsePortfolioItem(
  id: string,
  data: DocumentData,
): PortfolioItem {
  if (!isPortfolioItemType(data.type)) {
    throw new Error(`Portfolio item "${id}" has an unsupported type.`);
  }
  if (typeof data.title !== "string" || typeof data.summary !== "string") {
    throw new Error(`Portfolio item "${id}" is missing its title or summary.`);
  }
  if (typeof data.published !== "boolean") {
    throw new Error(`Portfolio item "${id}" has an invalid published value.`);
  }
  if (
    data.sortOrder !== undefined &&
    (typeof data.sortOrder !== "number" || !Number.isFinite(data.sortOrder))
  ) {
    throw new Error(`Portfolio item "${id}" has an invalid sort order.`);
  }
  if (
    data.technologies !== undefined &&
    (!Array.isArray(data.technologies) ||
      !data.technologies.every((value: unknown) => typeof value === "string"))
  ) {
    throw new Error(`Portfolio item "${id}" has an invalid technologies list.`);
  }

  return {
    id,
    type: data.type,
    title: data.title,
    summary: data.summary,
    published: data.published,
    sortOrder: data.sortOrder ?? 0,
    imagePath: optionalString(data, "imagePath"),
    link: optionalHttpsUrl(data),
    date: optionalString(data, "date"),
    organization: optionalString(data, "organization"),
    technologies: data.technologies,
  };
}

export function subscribeToPublishedPortfolioItems(
  onItems: (items: PortfolioItem[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  const itemsQuery = query(
    collection(requireFirestore(), "portfolioItems"),
    where("published", "==", true),
  );

  return onSnapshot(
    itemsQuery,
    (snapshot) => {
      try {
        const items = snapshot.docs
          .map((document) =>
            parsePortfolioItem(document.id, document.data()),
          )
          .sort((first, second) => first.sortOrder - second.sortOrder);
        onItems(items);
      } catch (error) {
        onError(
          error instanceof Error
            ? error
            : new Error("A published portfolio entry could not be read."),
        );
      }
    },
    onError,
  );
}

function toFirestoreData(
  input: PortfolioItemInput,
  clearMissingOptionalFields: boolean,
): DocumentData {
  const data: DocumentData = {
    type: input.type,
    title: input.title.trim(),
    summary: input.summary.trim(),
    published: input.published,
    sortOrder: input.sortOrder,
    updatedAt: serverTimestamp(),
  };

  function setOptionalString(key: string, value: string | undefined) {
    if (value?.trim()) {
      data[key] = value.trim();
    } else if (clearMissingOptionalFields) {
      data[key] = deleteField();
    }
  }

  setOptionalString("date", input.date);
  setOptionalString("organization", input.organization);
  setOptionalString("link", input.link);

  if (input.technologies?.length) {
    data.technologies = input.technologies;
  } else if (clearMissingOptionalFields) {
    data.technologies = deleteField();
  }

  return data;
}

export async function createPortfolioItem(
  input: PortfolioItemInput,
): Promise<string> {
  const document = await addDoc(
    collection(requireFirestore(), "portfolioItems"),
    {
      ...toFirestoreData(input, false),
      createdAt: serverTimestamp(),
    },
  );
  return document.id;
}

export async function updatePortfolioItem(
  id: string,
  input: PortfolioItemInput,
): Promise<void> {
  await updateDoc(
    doc(requireFirestore(), "portfolioItems", id),
    toFirestoreData(input, true),
  );
}

export async function deletePortfolioItem(id: string): Promise<void> {
  await deleteDoc(doc(requireFirestore(), "portfolioItems", id));
}

export function subscribeToAdminPortfolioItems(
  onItems: (items: PortfolioItem[]) => void,
  onError: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(requireFirestore(), "portfolioItems"),
    (snapshot) => {
      try {
        const items = snapshot.docs
          .map((document) =>
            parsePortfolioItem(document.id, document.data()),
          )
          .sort((first, second) => first.sortOrder - second.sortOrder);
        onItems(items);
      } catch (error) {
        onError(
          error instanceof Error
            ? error
            : new Error("A portfolio entry could not be read."),
        );
      }
    },
    onError,
  );
}
