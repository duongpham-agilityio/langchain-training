import { useEffect, useState } from 'react';
import { Outlet, useLocation, useSearchParams } from 'react-router';
import AppShell from '@/layouts/AppShell.tsx';
import AppSidebar from '@/layouts/AppSidebar.tsx';
import ComingSoonDialog from '@/components/common/ComingSoonDialog.tsx';
import ConnectionErrorDialog from '@/components/common/ConnectionErrorDialog.tsx';
import ToastViewport from '@/components/common/ToastViewport.tsx';
import { useAuth } from '@/hooks/use-auth.ts';
import { useThreadSession } from '@/hooks/use-thread-session.ts';
import { useThreadUrlSync } from '@/hooks/use-thread-url-sync.ts';
import ProjectTree from '@/components/project/ProjectTree.tsx';
import ProjectPicker from '@/components/project/ProjectPicker.tsx';
import CreateProjectDialog from '@/components/project/CreateProjectDialog.tsx';
import { useActiveProject } from '@/hooks/use-active-project.ts';
import {
  ROUTE_CHANGELOG,
  ROUTE_DASHBOARD,
  ROUTE_HISTORY,
  THREAD_SEARCH_PARAM,
} from '@/constants/routings.ts';
import AppProviders from './providers/AppProviders';

const WORKSPACE_NAME = 'Release Builder';

// AppSidebar is shared chrome across Dashboard and History — this is the one
// place both routes mount under, so it owns collapse state and the thread
// list. Both routes show the same full thread list (History.dc.html's sidebar
// is identical to Main.dc.html's); picking a thread from History navigates
// back to the Dashboard with it open. No thread is highlighted while History
// is the open route though — the store still holds the last thread id, but
// nothing on screen belongs to it. It also mounts the app-wide overlays
// (toasts, Coming soon dialog) and the thread <-> URL sync.
const AppContent = () => {
  const location = useLocation();
  const { session, signOut } = useAuth();
  const [searchParams] = useSearchParams();
  const {
    threadId,
    isDraftThread,
    threads,
    isThreadsLoading,
    selectThread,
    startNewChatInProject,
  } = useThreadSession();
  const { projects, isProjectsLoading, activeProject, setActiveProjectId } =
    useActiveProject();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  // Not persisted: every page visit starts at the picker until a project is chosen.
  const [hasChosenProject, setHasChosenProject] = useState(false);
  const hasNoProject = !isProjectsLoading && projects?.length === 0;

  // A reload or pasted link opens a thread without going through selectThread:
  // follow it to its project so the next run sends the right X-Project-Id.
  const openThreadProjectId = threads?.find((thread) => thread.id === threadId)?.projectId;
  useEffect(() => {
    if (openThreadProjectId) setActiveProjectId(openThreadProjectId);
  }, [openThreadProjectId, setActiveProjectId]);
  useThreadUrlSync();

  // The server answers 404 "Project not found" to a run or connect without a verified X-Project-Id. After a reload the
  // header is not known yet (projects still loading) or is the stored project while the open thread belongs to
  // another one (threads still loading). The chat mounts only once the header matches the open thread's project.
  const isProjectResolved =
    !isProjectsLoading &&
    !isThreadsLoading &&
    activeProject !== undefined &&
    (openThreadProjectId === undefined || openThreadProjectId === activeProject.id);

  const isHistoryActive = location.pathname === ROUTE_HISTORY;
  const isChangelogActive = location.pathname === ROUTE_CHANGELOG;
  const isDashboardActive = location.pathname === ROUTE_DASHBOARD;

  // The empty chat would open in a project nobody picked (the active one falls
  // back to the first), so the dashboard without an open thread asks first.
  const isPickingProject =
    isDashboardActive &&
    isDraftThread &&
    !searchParams.has(THREAD_SEARCH_PARAM) &&
    !hasChosenProject;

  const handleNewChatInProject = (projectId: string) => {
    setHasChosenProject(true);
    startNewChatInProject(projectId);
  };

  return (
    <AppShell
      sidebar={
        <AppSidebar
          isCollapsed={isSidebarCollapsed}
          onToggleCollapse={() => setIsSidebarCollapsed((value) => !value)}
          workspaceName={WORKSPACE_NAME}
          onNewProject={() => setIsCreatingProject(true)}
          userName={session?.user.email ?? 'Signed in'}
          onSignOut={signOut}
          isHistoryActive={isHistoryActive}
          isChangelogActive={isChangelogActive}
        >
          <ProjectTree
            projects={projects ?? []}
            threads={threads ?? []}
            activeProjectId={activeProject?.id}
            activeThreadId={isDashboardActive ? threadId : undefined}
            onSelectThread={selectThread}
            onNewChat={handleNewChatInProject}
          />
        </AppSidebar>
      }
    >
      {hasNoProject || !isProjectResolved ? null : isPickingProject ? (
        <ProjectPicker projects={projects ?? []} onSelect={handleNewChatInProject} />
      ) : (
        <Outlet />
      )}
      {hasNoProject && <CreateProjectDialog isRequired />}
      {isCreatingProject && !hasNoProject && (
        <CreateProjectDialog onClose={() => setIsCreatingProject(false)} />
      )}
      <ToastViewport />
      <ComingSoonDialog />
      <ConnectionErrorDialog />
    </AppShell>
  );
};

const App = () => (
  <AppProviders>
    <AppContent />
  </AppProviders>
);

export default App;
