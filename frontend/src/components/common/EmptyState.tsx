import React from "react";
import { FolderArchive } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 text-center bg-white rounded-lg border border-[#E3E7DE]",
        className
      )}
    >
      <div className="p-3 bg-[#F7F8F4] text-[#438F83] rounded-full mb-3">
        {icon || <FolderArchive className="h-6 w-6" />}
      </div>
      <h3 className="text-sm font-semibold text-[#26332F]">{title}</h3>
      <p className="mt-1 text-xs text-[#78847F] max-w-sm leading-relaxed">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};

