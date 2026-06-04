import { FileText, Mic, CheckSquare, Image as ImageIcon, Plus } from "lucide-react";

export default function NotesWidget() {
  const notes = [
    { id: 1, type: 'text', title: "Meeting with supplier", time: "2 hours ago", icon: FileText, color: "text-blue-600", bg: "bg-blue-50" },
    { id: 2, type: 'todo', title: "Check YKK zipper stock", time: "5 hours ago", icon: CheckSquare, color: "text-orange-600", bg: "bg-orange-50" },
    { id: 3, type: 'voice', title: "Customer requirements", time: "Yesterday", icon: Mic, color: "text-purple-600", bg: "bg-purple-50" },
    { id: 4, type: 'image', title: "New lace sample", time: "Yesterday", icon: ImageIcon, color: "text-green-600", bg: "bg-green-50" },
  ];

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm col-span-1">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">Recent Notes</h3>
          <p className="text-sm text-slate-500">Quick notebook access</p>
        </div>
        <button className="text-primary hover:bg-green-50 p-2 rounded-full transition">
          <Plus className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-3">
        {notes.map(note => {
          const Icon = note.icon;
          return (
            <div key={note.id} className="flex items-center p-3 rounded-lg border border-slate-100 hover:bg-slate-50 transition cursor-pointer">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mr-3 ${note.bg} ${note.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="font-bold text-slate-900 text-sm truncate">{note.title}</p>
                <p className="text-xs text-slate-500">{note.time}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
