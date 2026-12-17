import { Textarea } from "@/components2/ui/textarea";
import { ListSkeleton } from "@/components/admin/Skeletons";
import React, { useEffect, useMemo, useState } from 'react';
import { Lightbulb, Search, Eye, Trash2, Download, Mail, Phone } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/createClient';
import { ideaStages, ideaStatuses } from '@/const/ideas';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components2/ui/alert-dialog";
import { Label } from "@/components2/ui/label";
import { Button } from "@/components2/ui/button";
import { Input } from "@/components2/ui/input";
import { Badge } from "@/components2/ui/badge";
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from "@/components2/ui/sheet";

const stageLabel = (v) => ideaStages.find((s) => s.value === v)?.label || v;
const statusOf = (v) => ideaStatuses.find((s) => s.value === v) || ideaStatuses[0];
const formatDate = (d) => d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function AdminIdeas() {
    const [ideas, setIdeas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [viewing, setViewing] = useState(null);
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [toDelete, setToDelete] = useState(null);

    const fetchIdeas = async () => {
        setLoading(true);
        const { data, error } = await supabase.from('ideas').select('*').order('created_at', { ascending: false });
        if (error) {
            console.error('Error fetching ideas:', error);
            toast.error(/relation .*ideas/.test(error.message)
                ? 'Ideas table missing. Run the migration in supabase/migrations.'
                : 'Failed to load ideas');
        }
        setIdeas(data || []);
        setLoading(false);
    };

    useEffect(() => {
        fetchIdeas();
    }, []);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return ideas.filter((i) =>
            (statusFilter === 'all' || i.status === statusFilter) &&
            (!q || [i.title, i.name, i.email, i.department, i.problem].some((f) => f?.toLowerCase().includes(q)))
        );
    }, [ideas, search, statusFilter]);

    const counts = useMemo(
        () => Object.fromEntries(ideaStatuses.map((s) => [s.value, ideas.filter((i) => i.status === s.value).length])),
        [ideas]
    );

    const update = async (id, patch) => {
        setSaving(true);
        const { error } = await supabase.from('ideas').update(patch).eq('id', id);
        setSaving(false);
        if (error) {
            console.error(error);
            toast.error('Failed to update idea');
            return false;
        }
        setIdeas((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
        setViewing((v) => (v && v.id === id ? { ...v, ...patch } : v));
        return true;
    };

    const openIdea = (idea) => {
        setViewing(idea);
        setNotes(idea.notes || '');
        // Opening a new idea moves it to "reviewing" so the team knows someone has seen it.
        if (idea.status === 'new') update(idea.id, { status: 'reviewing' });
    };

    const handleDelete = async () => {
        if (!toDelete) return;
        const { error } = await supabase.from('ideas').delete().eq('id', toDelete.id);
        if (error) {
            toast.error('Failed to delete idea');
            return;
        }
        setIdeas((prev) => prev.filter((i) => i.id !== toDelete.id));
        if (viewing?.id === toDelete.id) setViewing(null);
        setToDelete(null);
        toast.success('Idea deleted');
    };

    const exportCSV = () => {
        const headers = ['Submitted', 'Title', 'Name', 'Email', 'Phone', 'Department', 'Year', 'Team', 'Stage', 'Status', 'Problem', 'Solution', 'Notes'];
        const rows = filtered.map((i) => [
            formatDate(i.created_at), i.title, i.name, i.email, i.phone, i.department, i.year, i.team,
            stageLabel(i.stage), statusOf(i.status).label, i.problem, i.solution, i.notes,
        ].map(csvCell).join(','));
        const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ideas_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="">
            <div className="max-w-7xl mx-auto">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-3">
                        <Lightbulb className="h-8 w-8 text-emerald-600" />
                        <div>
                            <h1 className="font-display text-2xl md:text-3xl text-ink">Idea Submissions</h1>
                            <p className="text-gray-600">Ideas sent through the "Submit an idea" form on the website</p>
                        </div>
                    </div>
                    <Button onClick={exportCSV} variant="outline" className="border-emerald-600 text-emerald-600 hover:bg-emerald-50" disabled={filtered.length === 0}>
                        <Download className="w-4 h-4 mr-2" /> Export CSV
                    </Button>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                    {ideaStatuses.map((s) => (
                        <button
                            key={s.value}
                            type="button"
                            onClick={() => setStatusFilter(statusFilter === s.value ? 'all' : s.value)}
                            className={`text-left bg-surface rounded-lg border p-4 transition-colors ${statusFilter === s.value ? 'border-emerald-600 ring-1 ring-emerald-600' : 'hover:border-gray-300'}`}
                        >
                            <p className="text-sm text-gray-500">{s.label}</p>
                            <p className="font-display text-3xl text-gray-900">{counts[s.value] || 0}</p>
                        </button>
                    ))}
                </div>

                <div className="bg-surface rounded-lg border p-4 mb-6">
                    <Label htmlFor="idea-search" className="mb-1 font-medium text-gray-700">Search</Label>
                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <Input id="idea-search" placeholder="Title, name, email, department or problem..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-10" />
                    </div>
                </div>

                <div className="bg-surface rounded-lg border overflow-hidden">
                    {loading ? (
                        <div className="p-4"><ListSkeleton rows={4} /></div>
                    ) : filtered.length === 0 ? (
                        <div className="text-center py-12">
                            <Lightbulb className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                            <p className="text-gray-500">{ideas.length === 0 ? 'No ideas submitted yet' : 'No ideas match your filters'}</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {['Idea', 'Submitted by', 'Stage', 'Status', 'Received', 'Actions'].map((h) => (
                                            <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200">
                                    {filtered.map((i) => (
                                        <tr key={i.id} className="hover:bg-gray-50">
                                            <td className="px-4 py-4 max-w-xs">
                                                <p className="text-sm font-medium text-gray-900">{i.title}</p>
                                                <p className="text-sm text-gray-500 truncate">{i.problem}</p>
                                            </td>
                                            <td className="px-4 py-4 text-sm">
                                                <p className="text-gray-900">{i.name}</p>
                                                <p className="text-gray-500">{i.department} · {i.year}</p>
                                            </td>
                                            <td className="px-4 py-4 text-sm text-gray-700">{stageLabel(i.stage)}</td>
                                            <td className="px-4 py-4">
                                                <Badge variant="outline" className={statusOf(i.status).color}>{statusOf(i.status).label}</Badge>
                                            </td>
                                            <td className="px-4 py-4 text-sm text-gray-500 whitespace-nowrap">{formatDate(i.created_at)}</td>
                                            <td className="px-4 py-4 whitespace-nowrap">
                                                <Button variant="ghost" size="sm" onClick={() => openIdea(i)} className="text-emerald-600 hover:text-emerald-900">
                                                    <Eye className="h-4 w-4 mr-1" /> Open
                                                </Button>
                                                <Button data-edit variant="ghost" size="sm" onClick={() => setToDelete(i)} className="text-red-600 hover:text-red-900">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <Sheet open={Boolean(viewing)} onOpenChange={(open) => !open && setViewing(null)}>
                <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
                    {viewing && (
                        <>
                            <SheetHeader>
                                <SheetTitle>{viewing.title}</SheetTitle>
                                <SheetDescription>Submitted {formatDate(viewing.created_at)} · {stageLabel(viewing.stage)}</SheetDescription>
                            </SheetHeader>
                            <div className="grid gap-5 py-4">
                                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <Label className="text-gray-500">Submitted by</Label>
                                        <p className="mt-1 font-medium">{viewing.name}</p>
                                        <p className="text-gray-600">{viewing.department} · {viewing.year}</p>
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-gray-500">Contact</Label>
                                        <a href={`mailto:${viewing.email}`} className="flex items-center gap-2 text-emerald-700 hover:underline"><Mail className="h-4 w-4" />{viewing.email}</a>
                                        <a href={`tel:${viewing.phone}`} className="flex items-center gap-2 text-emerald-700 hover:underline"><Phone className="h-4 w-4" />{viewing.phone}</a>
                                    </div>
                                </div>
                                {viewing.team && (
                                    <div>
                                        <Label className="text-gray-500">Teammates</Label>
                                        <p className="mt-1 text-gray-800 whitespace-pre-wrap">{viewing.team}</p>
                                    </div>
                                )}
                                <div>
                                    <Label className="text-gray-500">Problem</Label>
                                    <p className="mt-1 text-gray-800 whitespace-pre-wrap">{viewing.problem}</p>
                                </div>
                                <div>
                                    <Label className="text-gray-500">Solution</Label>
                                    <p className="mt-1 text-gray-800 whitespace-pre-wrap">{viewing.solution}</p>
                                </div>
                                <div data-edit>
                                    <Label className="text-gray-500">Status</Label>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {ideaStatuses.map((s) => (
                                            <Button data-edit
                                                key={s.value}
                                                type="button"
                                                size="sm"
                                                variant={viewing.status === s.value ? 'default' : 'outline'}
                                                disabled={saving}
                                                onClick={() => update(viewing.id, { status: s.value })}
                                            >
                                                {s.label}
                                            </Button>
                                        ))}
                                    </div>
                                </div>
                                <div>
                                    <Label htmlFor="idea-notes" className="text-gray-500">Internal notes</Label>
                                    <Textarea
                                        id="idea-notes"
                                        rows={4}
                                        maxLength={4000}
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)}
                                        placeholder="Mentor assigned, next steps, follow-up date..."
                                        className="mt-1"
                                    />
                                    <Button data-edit
                                        type="button"
                                        className="mt-2 bg-emerald-600 hover:bg-emerald-700 text-white"
                                        disabled={saving || notes === (viewing.notes || '')}
                                        onClick={async () => (await update(viewing.id, { notes: notes || null })) && toast.success('Notes saved')}
                                    >
                                        Save notes
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>

            <AlertDialog open={Boolean(toDelete)} onOpenChange={(open) => !open && setToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this idea?</AlertDialogTitle>
                        <AlertDialogDescription>
                            "{toDelete?.title}" from {toDelete?.name} will be permanently removed. This cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} className="bg-red-600 hover:bg-red-700 text-white">Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

export default AdminIdeas;
