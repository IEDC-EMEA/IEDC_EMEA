import { ListSkeleton } from "@/components/admin/Skeletons";
import EventForm, { statusOptions } from "@/components/admin/EventForm";
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, Search, Image as ImageIcon, Calendar, Clock, MapPin, Plus, Trash2, Edit, Eye, EyeOff, Link, Globe, Building, Smartphone } from 'lucide-react';
import { supabase } from '@/lib/createClient';
import { toast } from 'sonner';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components2/ui/alert-dialog"
import { Label } from "@/components2/ui/label"
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from "@/components2/ui/sheet"
import { Button } from "@/components2/ui/button"
import { Badge } from "@/components2/ui/badge"
import ImagePreview from '../../components2/ImagePreview';

function Events() {
    const [events, setEvents] = useState([]);
    const [searchParams] = useSearchParams();
    // Dashboard "New event" links here with ?new=1 to open the form directly.
    const [showForm, setShowForm] = useState(Boolean(searchParams.get("new")));
    const [editingEvent, setEditingEvent] = useState(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [statusDialogOpen, setStatusDialogOpen] = useState(false);
    const [eventToAction, setEventToAction] = useState(null);
    const [viewEvent, setViewEvent] = useState(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');
    const [query, setQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [sort, setSort] = useState('newest');

    // Event types
    const eventTypes = [
        { value: 'online', label: 'Online', icon: Globe },
        { value: 'offline', label: 'Offline', icon: Building },
        { value: 'both', label: 'Hybrid', icon: Smartphone }
    ];


    // Helper function to delete image from Supabase Storage
    const deleteImageFromSupabase = async (url) => {
        try {
            if (!url) return;
            
            // Extract file path from URL
            const urlParts = url.split('/');
            const filePath = urlParts.slice(urlParts.indexOf('events')).join('/');
            
            const { error } = await supabase.storage
                .from('portfolio')
                .remove([filePath]);

            if (error) {
                console.error('Error deleting image:', error);
            }
        } catch (error) {
            console.error('Error deleting image:', error);
        }
    };

    // Fetch events from Supabase
    const fetchEvents = async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('events')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;

            setEvents(data || []);
        } catch (error) {
            console.error("Error fetching events: ", error);
            toast.error("Failed to load events");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchEvents();
    }, []);

    const handleDelete = async () => {
        if (!eventToAction) return;

        try {
            // Delete image from storage
            if (eventToAction.image_url) {
                await deleteImageFromSupabase(eventToAction.image_url);
            }

            // Delete from database
            const { error } = await supabase
                .from('events')
                .delete()
                .eq('id', eventToAction.id);

            if (error) throw error;

            // Update local state
            setEvents((prev) => prev.filter((event) => event.id !== eventToAction.id));
            setDeleteDialogOpen(false);
            toast.success("Event deleted successfully!");

        } catch (error) {
            console.error("Error deleting event: ", error);
            toast.error("Failed to delete event");
        }
    };

    const handleEdit = (event) => {
        setShowForm(true);
        setEditingEvent(event);
    };

    const handleStatusUpdate = async () => {
        if (!eventToAction) return;

        try {
            const { error } = await supabase
                .from('events')
                .update({
                    status: eventToAction.newValue,
                    updated_at: new Date().toISOString()
                })
                .eq('id', eventToAction.id);

            if (error) throw error;

            // Update local state
            setEvents((prev) =>
                prev.map((event) =>
                    event.id === eventToAction.id
                        ? { ...event, status: eventToAction.newValue }
                        : event
                )
            );

            setStatusDialogOpen(false);
            toast.success("Status updated successfully!");

        } catch (error) {
            console.error("Error updating event status: ", error);
            toast.error("Failed to update status");
        }
    };

    const openStatusDialog = (event, newValue) => {
        setEventToAction({ id: event.id, newValue });
        setStatusDialogOpen(true);
    };

    const openDeleteDialog = (event) => {
        setEventToAction(event);
        setDeleteDialogOpen(true);
    };

    const handleViewEvent = (event) => {
        setViewEvent(event);
        setSheetOpen(true);
    };

    const formatDateTime = (dateString) => {
        if (!dateString) return 'N/A';
        const date = new Date(dateString);
        return date.toLocaleString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const cancelEdit = () => {
        setEditingEvent(null);
        setShowForm(false);
    };

    const handleSaved = (row) => {
        setEvents((prev) => (prev.some((ev) => ev.id === row.id) ? prev.map((ev) => (ev.id === row.id ? { ...ev, ...row } : ev)) : [row, ...prev]));
        cancelEdit();
    };

    const getTypeIcon = (type) => {
        const typeObj = eventTypes.find(t => t.value === type);
        return typeObj ? typeObj.icon : Globe;
    };

    const getTypeLabel = (type) => {
        const typeObj = eventTypes.find(t => t.value === type);
        return typeObj ? typeObj.label : 'Online';
    };

    // Programmes and the events inside them are managed under Programmes, so this list is standalone events only.
    const standalone = events.filter((ev) => !ev.is_featured && ev.parent_id == null);
    const q = query.trim().toLowerCase();
    const visibleEvents = standalone
        .filter((ev) => statusFilter === 'all' || ev.status === statusFilter)
        .filter((ev) => typeFilter === 'all' || ev.type === typeFilter)
        .filter((ev) => !q || [ev.name, ev.venue, ev.description].some((t) => t?.toLowerCase().includes(q)))
        .sort((a, b) => (sort === 'newest' ? 1 : -1) * (new Date(b.start_at) - new Date(a.start_at)));
    const filtering = Boolean(q) || typeFilter !== 'all' || statusFilter !== 'all';

    const counts = (v) => standalone.filter((ev) => ev.status === v).length;
    const chips = [
        { value: 'all', label: 'All', n: standalone.length },
        { value: 'published', label: 'Live', n: counts('published') },
        { value: 'draft', label: 'Draft', n: counts('draft') },
        { value: 'cancelled', label: 'Cancelled', n: counts('cancelled') },
    ];
    const statusChip = {
        published: 'bg-moss-tint text-moss-deep',
        draft: 'bg-sun/30 text-ink',
        cancelled: 'bg-signal/15 text-signal',
    };

    return (
        <div>
            {showForm ? (
                <div className="space-y-4">
                    <Button variant="ghost" onClick={cancelEdit} className="-ml-3"><ArrowLeft className="h-4 w-4" /> All events</Button>
                    <EventForm
                        key={editingEvent?.id ?? 'new'}
                        event={editingEvent}
                        onSaved={handleSaved}
                        onCancel={cancelEdit}
                    />
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="max-w-2xl text-sm text-ink-soft">
                            One-off events. Events that belong to a programme such as EMIRISE are managed under Programmes.
                        </p>
                        <Button data-edit onClick={() => { setEditingEvent(null); setShowForm(true); }}>
                            <Plus className="h-4 w-4" /> Add event
                        </Button>
                    </div>

                    <div role="group" aria-label="Filter events by status" className="flex flex-wrap gap-2">
                        {chips.map((c) => (
                            <button
                                key={c.value}
                                type="button"
                                aria-pressed={statusFilter === c.value}
                                onClick={() => setStatusFilter(c.value)}
                                className={`rounded-full px-3.5 py-1.5 text-sm transition-colors ${statusFilter === c.value ? 'bg-moss text-paper' : 'bg-surface text-ink-soft ring-1 ring-ink/10 hover:text-ink'}`}
                            >
                                {c.label} <span className="opacity-70">{c.n}</span>
                            </button>
                        ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative min-w-60 flex-1 sm:max-w-sm">
                            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-mute" aria-hidden />
                            <input type="search" aria-label="Search events" placeholder="Search name, venue or description" value={query} onChange={(e) => setQuery(e.target.value)} className="field pl-9" />
                        </div>
                        <select aria-label="Filter by type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="field w-auto">
                            <option value="all">Online and offline</option>
                            <option value="online">Online</option>
                            <option value="offline">Offline</option>
                        </select>
                        <select aria-label="Sort events" value={sort} onChange={(e) => setSort(e.target.value)} className="field w-auto">
                            <option value="newest">Newest first</option>
                            <option value="oldest">Oldest first</option>
                        </select>
                        <p className="text-sm text-ink-soft" aria-live="polite">{filtering ? `${visibleEvents.length} of ${standalone.length}` : ''}</p>
                    </div>

                    {loading && standalone.length === 0 ? (
                        <ListSkeleton rows={4} />
                    ) : visibleEvents.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-ink/20 p-10 text-center">
                            <Calendar className="mx-auto mb-3 h-10 w-10 text-ink-mute" aria-hidden />
                            <p className="font-medium text-ink">{standalone.length === 0 ? 'No events yet' : 'No events match'}</p>
                            <p className="mt-1 text-sm text-ink-soft">{standalone.length === 0 ? 'Add your first event. Programme events live under Programmes.' : 'Change the search or filters above.'}</p>
                        </div>
                    ) : (
                        <ul className="grid gap-4 xl:grid-cols-2">
                            {visibleEvents.map((event) => {
                                const TypeIcon = getTypeIcon(event.type);
                                return (
                                    <li key={event.id} className="flex gap-4 rounded-2xl bg-surface p-4 ring-1 ring-ink/[0.06]">
                                        <button
                                            type="button"
                                            onClick={() => handleViewEvent(event)}
                                            aria-label={`View ${event.name}`}
                                            className="flex h-32 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-paper-deep text-ink-mute"
                                        >
                                            {event.image_url ? <img src={event.image_url} alt="" className="h-full w-full object-contain" /> : <ImageIcon className="h-6 w-6" aria-hidden />}
                                        </button>
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <h3 className="truncate font-medium text-ink">{event.name}</h3>
                                                <span className={`rounded-full px-2 py-0.5 text-xs ${statusChip[event.status] || 'bg-paper-deep'}`}>
                                                    {statusOptions.find((o) => o.value === event.status)?.label || event.status}
                                                </span>
                                            </div>
                                            <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-soft">
                                                <span className="inline-flex items-center gap-1"><Calendar className="h-3.5 w-3.5" aria-hidden /> {formatDateTime(event.start_at)}</span>
                                                <span className="inline-flex items-center gap-1"><TypeIcon className="h-3.5 w-3.5" aria-hidden /> {getTypeLabel(event.type)}</span>
                                                {event.venue && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden /> {event.venue}</span>}
                                            </p>
                                            <p className="mt-2 line-clamp-2 text-sm text-ink-soft">{event.description}</p>
                                            <div className="mt-auto flex flex-wrap items-center gap-1 pt-3">
                                                <Button variant="outline" size="sm" onClick={() => handleViewEvent(event)}><Eye className="h-4 w-4" /> View</Button>
                                                <Button data-edit variant="outline" size="sm" onClick={() => handleEdit(event)}><Edit className="h-4 w-4" /> Edit</Button>
                                                {event.status !== 'cancelled' && (
                                                    <Button data-edit variant="ghost" size="sm" onClick={() => openStatusDialog(event, event.status === 'published' ? 'draft' : 'published')}>
                                                        {event.status === 'published' ? <><EyeOff className="h-4 w-4" /> Unpublish</> : <><Eye className="h-4 w-4" /> Publish</>}
                                                    </Button>
                                                )}
                                                <Button data-edit variant="ghost" size="sm" onClick={() => openDeleteDialog(event)} className="ml-auto text-signal"><Trash2 className="h-4 w-4" /> Delete</Button>
                                            </div>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            )}

            {/* View Event Sheet */}
            <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
                <SheetContent side="right" className="w-full sm:max-w-2xl overflow-y-auto">
                    {viewEvent && (
                        <>
                            <SheetHeader>
                                <SheetTitle>{viewEvent.name}</SheetTitle>
                                <SheetDescription>
                                    Event details and information
                                </SheetDescription>
                            </SheetHeader>
                            <div className="grid gap-4 py-4">
                                {viewEvent.image_url && (
                                    <div className="flex items-center gap-3 rounded-xl bg-paper-deep p-3 text-sm text-ink-soft">
                                    <ImagePreview
                                        src={viewEvent.image_url}
                                        alt={viewEvent.name}
                                        size="h-44 w-36 shrink-0 bg-ink/5"
                                        fit="object-contain"
                                    />
                                    <p>Poster. Hover it and tap the eye to see it full size.</p>
                                    </div>
                                )}
                                
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-sm font-medium text-gray-500">Type</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                            {(() => {
                                                const TypeIcon = getTypeIcon(viewEvent.type);
                                                return <TypeIcon className="h-4 w-4 text-emerald-600" />;
                                            })()}
                                            <p className="font-medium">{getTypeLabel(viewEvent.type)}</p>
                                        </div>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium text-gray-500">Status</Label>
                                        <div className="mt-1">
                                            <Badge
                                                variant="outline"
                                                className={statusOptions.find(s => s.value === viewEvent.status)?.color}
                                            >
                                                {statusOptions.find(s => s.value === viewEvent.status)?.label}
                                            </Badge>
                                        </div>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium text-gray-500">Start Time</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                            <Calendar className="h-4 w-4 text-gray-400" />
                                            <p>{formatDateTime(viewEvent.start_at)}</p>
                                        </div>
                                    </div>
                                    <div>
                                        <Label className="text-sm font-medium text-gray-500">End Time</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                            <Clock className="h-4 w-4 text-gray-400" />
                                            <p>{formatDateTime(viewEvent.end_at)}</p>
                                        </div>
                                    </div>
                                </div>
                                
                                <div>
                                    <Label className="text-sm font-medium text-gray-500">Venue</Label>
                                    <div className="flex items-center gap-2 mt-1">
                                        <MapPin className="h-4 w-4 text-gray-400" />
                                        <p>{viewEvent.venue}</p>
                                    </div>
                                </div>
                                
                                <div>
                                    <Label className="text-sm font-medium text-gray-500">Description</Label>
                                    <p className="mt-1 text-gray-700 whitespace-pre-wrap">{viewEvent.description}</p>
                                </div>
                                
                                {viewEvent.registration_link && (
                                    <div>
                                        <Label className="text-sm font-medium text-gray-500">Registration Link</Label>
                                        <a 
                                            href={viewEvent.registration_link} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="mt-1 inline-flex items-center gap-2 text-emerald-600 hover:text-emerald-800 hover:underline"
                                        >
                                            <Link className="h-4 w-4" />
                                            {viewEvent.registration_link}
                                        </a>
                                    </div>
                                )}
                            </div>
                            <SheetFooter>
                                <SheetClose asChild>
                                    <Button>Close</Button>
                                </SheetClose>
                            </SheetFooter>
                        </>
                    )}
                </SheetContent>
            </Sheet>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete the event
                            and remove it from our servers.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction 
                            onClick={handleDelete} 
                            className="bg-red-600 hover:bg-red-700 text-white"
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

            {/* Status Update Dialog */}
            <AlertDialog open={statusDialogOpen} onOpenChange={setStatusDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Update Event Status</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to change the status of this event?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleStatusUpdate}>
                            Update Status
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

export default Events;