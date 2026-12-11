import { getErrorMessages, type ErrorMessage } from "../utils/errors";

interface FieldErrorProps {
  fieldId: string;
  message: ErrorMessage;
}

export function FieldError({ fieldId, message }: FieldErrorProps) {
  return getErrorMessages(message).map((text, index) => (
    <p id={`${fieldId}-error-${index + 1}`} key={`${fieldId}-${index}`} role="alert">
      {text}
    </p>
  ));
}
