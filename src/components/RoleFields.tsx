import { Field, inputClass } from "./ui";

const IDEAS = ["AC technician", "Carpenter", "Cleaner", "Driver", "Electrician", "IT technician", "Painter", "Plumber", "Site supervisor"];

// What someone does, in the company's own words. `prefix` keeps ids apart when two forms
// are on one page.
export function RoleFields({ prefix = "", jobTitle = "", about = "" }: { prefix?: string; jobTitle?: string; about?: string }) {
  return (
    <>
      <Field label="Role" htmlFor={`${prefix}job-title`} hint="Optional. What they do, in your words.">
        <input
          id={`${prefix}job-title`}
          name="job_title"
          list={`${prefix}job-titles`}
          maxLength={60}
          autoComplete="off"
          defaultValue={jobTitle}
          placeholder="Electrician"
          className={inputClass}
        />
        <datalist id={`${prefix}job-titles`}>
          {IDEAS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </Field>
      <div className="sm:col-span-2">
        <Field label="Description" htmlFor={`${prefix}about`} hint="Optional. Skills, areas, working days: anything that helps you pick the right person.">
          <textarea
            id={`${prefix}about`}
            name="about"
            rows={2}
            maxLength={300}
            defaultValue={about}
            placeholder="Wiring and AC. Covers Sharjah and Ajman."
            className={inputClass}
          />
        </Field>
      </div>
    </>
  );
}
