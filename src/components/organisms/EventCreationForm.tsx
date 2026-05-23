import React, { useState } from "react";
import { PlusCircle } from "lucide-react";
import { Button } from "../atoms/Button";
import { Input } from "../atoms/Input";

interface EventCreationFormProps {
  onSubmit: (data: {
    title: string;
    description: string;
    date: string;
    time: string;
    venue: string;
    organization: string;
    capacity: number;
  }) => Promise<void>;
  isLoading?: boolean;
}

export const EventCreationForm: React.FC<EventCreationFormProps> = ({
  onSubmit,
  isLoading = false,
}) => {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [venue, setVenue] = useState("");
  const [organization, setOrganization] = useState("");
  const [capacity, setCapacity] = useState<number>(50);

  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = "Title is required";
    if (!description.trim()) newErrors.description = "Description is required";
    if (!date) newErrors.date = "Date is required";
    if (!time) newErrors.time = "Time is required";
    if (!venue.trim()) newErrors.venue = "Venue is required";
    if (!organization.trim()) newErrors.organization = "Organization name is required";
    if (!capacity || capacity < 1) newErrors.capacity = "Capacity must be at least 1";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await onSubmit({
        title,
        description,
        date,
        time,
        venue,
        organization,
        capacity,
      });

      // Reset form variables upon successful submit
      setTitle("");
      setDescription("");
      setDate("");
      setTime("");
      setVenue("");
      setOrganization("");
      setCapacity(50);
      setErrors({});
    } catch (err) {
      console.error("Form submit failure", err);
    }
  };

  return (
    <form
      id="event_creation_form"
      onSubmit={handleSubmit}
      className="space-y-5 bg-white dark:bg-zinc-900 border-2 border-zinc-200 dark:border-zinc-800 p-6 md:p-8 rounded-3xl shadow-sm"
    >
      <div className="border-b-2 border-zinc-100 dark:border-zinc-800/80 pb-3 mb-1">
        <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
          <PlusCircle size={18} className="text-indigo-600" />
          Create New Event
        </h3>
        <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
          Fill in details for your student organization event. All fields are required.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <Input
            label="Event Title"
            placeholder="E.g., CSS Hackathon Kickoff Mixer"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            disabled={isLoading}
            id="form_title_input"
          />
        </div>

        <div className="md:col-span-2">
          <div className="flex flex-col gap-1.5 font-sans">
            <label
              htmlFor="form_desc_input"
              className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 dark:text-zinc-400 font-mono"
            >
              Detailed Description
            </label>
            <textarea
              id="form_desc_input"
              rows={3}
              placeholder="Provide agenda, guest information, and food details..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isLoading}
              className={`w-full px-4 py-2 text-sm bg-white dark:bg-zinc-900 border-2 ${
                errors.description
                  ? "border-rose-500 focus:ring-rose-500/20 focus:border-rose-500"
                  : "border-zinc-200 dark:border-zinc-800 focus:ring-indigo-500/20 focus:border-indigo-500"
              } rounded-xl shadow-xs transition-all focus:outline-none focus:ring-4 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-500`}
            />
            {errors.description && (
              <p className="text-xs text-rose-500 font-medium mt-0.5">
                {errors.description}
              </p>
            )}
          </div>
        </div>

        <div>
          <Input
            label="Hosting Organization"
            placeholder="E.g., Computer Science Society"
            value={organization}
            onChange={(e) => setOrganization(e.target.value)}
            error={errors.organization}
            disabled={isLoading}
            id="form_org_input"
          />
        </div>

        <div>
          <Input
            label="Venue Location"
            placeholder="E.g., Tech Building Lounge Room 301"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            error={errors.venue}
            disabled={isLoading}
            id="form_venue_input"
          />
        </div>

        <div>
          <Input
            type="date"
            label="Date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            error={errors.date}
            disabled={isLoading}
            id="form_date_input"
          />
        </div>

        <div>
          <Input
            type="time"
            label="Start Time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            error={errors.time}
            disabled={isLoading}
            id="form_time_input"
          />
        </div>

        <div>
          <Input
            type="number"
            label="Capacity Limit"
            placeholder="50"
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            error={errors.capacity}
            disabled={isLoading}
            id="form_capacity_input"
          />
        </div>

        <div className="flex items-end justify-end md:col-span-1 pt-1">
          <Button
            type="submit"
            className="w-full md:w-auto px-6 py-2.5 font-bold"
            isLoading={isLoading}
            id="form_submit_btn"
          >
            Deploy Event Details
          </Button>
        </div>
      </div>
    </form>
  );
};
