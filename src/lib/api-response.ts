import { ZodError } from "zod";

export function errorMessage(error: unknown) {
  if (error instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of error.issues) fields[issue.path.join(".") || "form"] = issue.message;
    return { status: 400, body: { error: "Please check the submitted values.", fields } };
  }
  console.error(error);
  return { status: 500, body: { error: "Something went wrong. Please try again." } };
}
