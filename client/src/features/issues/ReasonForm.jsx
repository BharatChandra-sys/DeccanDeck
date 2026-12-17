import { Button, Field } from '../../components/ui.jsx';

export function ReasonForm({ move, isPending, onSubmit, onCancel }) {
  const submit = (event) => {
    event.preventDefault();
    onSubmit(new FormData(event.currentTarget).get('reason').trim());
  };
  return (
    <form onSubmit={submit} className="max-w-xl space-y-4">
      <Field
        label={move.ask}
        name="reason"
        as="textarea"
        rows={3}
        minLength={3}
        maxLength={1000}
        required={move.required}
        autoFocus
      />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" disabled={isPending}>
          {move.label}
        </Button>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
