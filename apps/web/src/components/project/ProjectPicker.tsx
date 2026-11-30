import { useState } from 'react';
import { ChevronDown, FolderOpen } from 'lucide-react';
import type { Project } from '@training/contracts';
import DropdownMenu from '@/components/common/DropdownMenu.tsx';

interface ProjectPickerProps {
  projects: Project[];
  onSelect: (projectId: string) => void;
}

// Shown in place of the empty chat until the user picks the project the new
// chat belongs to. Picking one starts the chat at once.
const ProjectPicker = ({ projects, onSelect }: ProjectPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="flex h-full flex-1 flex-col items-center justify-center gap-2 px-6 text-center">
      <span className="bg-surface-container text-on-surface-variant mb-1 flex size-11 shrink-0 items-center justify-center rounded-xl">
        <FolderOpen className="size-5" />
      </span>
      <h1 className="text-body-lg text-on-surface font-semibold">
        Choose a project to chat in
      </h1>
      <p className="text-body-md text-on-surface-variant max-w-[320px] leading-relaxed">
        Each chat and its release notes belong to one project.
      </p>
      <div className="relative mt-3">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((value) => !value)}
          className="bg-surface-container-lowest text-body-md text-on-surface hover:bg-surface-container flex h-10 w-64 cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 font-medium shadow-sm"
        >
          <span>Select a project</span>
          <ChevronDown className="text-on-surface-variant size-4 shrink-0" />
        </button>
        <DropdownMenu
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          className="top-full mt-1.5 w-64 text-left"
        >
          {projects.map((project) => (
            <DropdownMenu.Item
              key={project.id}
              onClick={() => {
                setIsOpen(false);
                onSelect(project.id);
              }}
            >
              {project.name}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu>
      </div>
    </div>
  );
};

export default ProjectPicker;
