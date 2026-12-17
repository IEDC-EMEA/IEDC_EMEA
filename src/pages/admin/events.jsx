import { ListSkeleton } from "@/components/admin/Skeletons";
import EventForm, { statusOptions } from "@/components/admin/EventForm";
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, Plus, Trash2, Edit, Eye, EyeOff, Link, XCircle, Globe, Building, Smartphone } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components2/ui/tabs"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components2/ui/select"
import { Badge } from "@/components2/ui/badge"
import ImagePreview from '../../components2/ImagePreview';

function Events() {
    const [events, setEvents] = useState([]);
    const [searchParams] = useSearchParams();
    // Dashboard "New event" links here with ?new=1 to open the form directly.
    const [activeTab, setActiveTab] = useState(searchParams.get("new") ? "add" : "view");
    const [editingEvent, setEditingEvent] = useState(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [statusDialogOpen, setStatusDialogOpen] = useState(false);
    const [eventToAction, setEventToAction] = useState(null);
    const [viewEvent, setViewEvent] = useState(null);
    const [sheetOpen, setSheetOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('all');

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
        setActiveTab("view");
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
    const visibleEvents = standalone.filter((ev) => statusFilter === 'all' || ev.status === statusFilter);

    return (
        <div className="">
            <div className="w-full">
                <div className="bg-surface rounded-lg shadow-sm ring-1 ring-ink/[0.06] overflow-hidden">
                    {/* Header */}
                    <div className="px-4 md:px-6 py-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                        <div className="flex items-center gap-3">
                            <Calendar className="h-8 w-8 text-emerald-600" />
                            <div>
                                <h2 className="font-display text-2xl md:text-3xl text-ink">Events Manager</h2>
                                <p className="text-sm text-gray-500">Create and manage your events</p>
                            </div>
                        </div>
                        <Button data-edit
                            onClick={() => {
                                setEditingEvent(null);
                                setActiveTab("add");
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                        >
                            <Plus className="h-4 w-4" />
                            Add Event
                        </Button>
                    </div>

                    {/* Tabs for View Events and Add Event */}
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                        <TabsList className="mx-4 mt-4 grid grid-cols-2 md:mx-6">
                            <TabsTrigger value="view">View Events</TabsTrigger>
                            <TabsTrigger data-edit value="add">{editingEvent ? 'Edit Event' : 'Add Event'}</TabsTrigger>
                        </TabsList>

                        {/* View Events Tab */}
                        <TabsContent value="view" className="p-4 md:p-6">
                            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
                                <h2 className="text-lg font-semibold text-gray-900">
                                    Events ({visibleEvents.length}{visibleEvents.length !== standalone.length ? ` of ${standalone.length}` : ''})
                                </h2>
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm text-gray-500">Filter:</span>
                                    <Select value={statusFilter} onValueChange={setStatusFilter}>
                                        <SelectTrigger className="h-9 w-40" aria-label="Filter events by status">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">Any status</SelectItem>
                                            <SelectItem value="published">Published</SelectItem>
                                            <SelectItem value="draft">Draft</SelectItem>
                                            <SelectItem value="cancelled">Cancelled</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {standalone.length === 0 ? (
                                loading ? (
                                    <div className="p-4"><ListSkeleton rows={4} /></div>
                                ) : (
                                    <div className="text-center py-8">
                                        <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                                        <p className="text-gray-500 text-lg">No events created yet</p>
                                        <p className="text-gray-400">Click "Add Event" to create your first event</p>
                                    </div>
                                )) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full table-auto">
                                        <thead>
                                            <tr className="bg-gray-50">
                                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Event
                                                </th>
                                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Type
                                                </th>
                                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Date & Time
                                                </th>
                                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Status
                                                </th>
                                                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-surface divide-y divide-gray-200">
                                            {visibleEvents.map((event) => {
                                                const TypeIcon = getTypeIcon(event.type);
                                                return (
                                                    <tr key={event.id} className="hover:bg-gray-50">
                                                        <td className="px-4 py-4">
                                                            <div className="flex items-center">
                                                                {event.image_url && (
                                                                    <ImagePreview
                                                                        src={event.image_url}
                                                                        alt={event.name}
                                                                        size="h-12 w-12 object-cover rounded mr-3"
                                                                    />
                                                                )}
                                                                <div>
                                                                    <div className="text-sm font-medium text-gray-900 flex flex-wrap items-center gap-2">
                                                                        {event.name}
                                                                    </div>
                                                                    <div className="text-sm text-gray-500 truncate max-w-xs">
                                                                        {event.description?.substring(0, 60)}...
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-4">
                                                            <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center gap-1">
                                                                <TypeIcon className="h-3 w-3" />
                                                                {getTypeLabel(event.type)}
                                                            </Badge>
                                                        </td>
                                                        <td className="px-4 py-4 whitespace-nowrap">
                                                            <div className="text-sm text-gray-900">
                                                                <div className="flex items-center">
                                                                    <Calendar className="h-4 w-4 text-gray-400 mr-1" />
                                                                    {formatDateTime(event.start_at)}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-4">
                                                            <div className="flex items-center">
                                                                <Badge
                                                                    variant="outline"
                                                                    className={statusOptions.find(s => s.value === event.status)?.color}
                                                                >
                                                                    {event.status === 'published' && <Eye className="h-3 w-3 mr-1" />}
                                                                    {event.status === 'draft' && <EyeOff className="h-3 w-3 mr-1" />}
                                                                    {event.status === 'cancelled' && <XCircle className="h-3 w-3 mr-1" />}
                                                                    {statusOptions.find(s => s.value === event.status)?.label || event.status}
                                                                </Badge>
                                                                {event.status !== 'cancelled' && (
                                                                    <Button data-edit
                                                                        variant="ghost"
                                                                        size="sm"
                                                                        onClick={() => openStatusDialog(
                                                                            event,
                                                                            event.status === 'published' ? 'draft' : 'published'
                                                                        )}
                                                                        className="ml-2 text-gray-400 hover:text-gray-600"
                                                                    >
                                                                        {event.status === 'published' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                                    </Button>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-4 whitespace-nowrap text-sm font-medium">
                                                            <div className="flex items-center gap-2">
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => handleViewEvent(event)}
                                                                    className="text-emerald-600 hover:text-emerald-900 flex items-center gap-1"
                                                                >
                                                                    <Eye className="h-4 w-4" />
                                                                    View
                                                                </Button>
                                                                <Button data-edit
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => handleEdit(event)}
                                                                    className="text-blue-600 hover:text-blue-900 flex items-center gap-1"
                                                                >
                                                                    <Edit className="h-4 w-4" />
                                                                    Edit
                                                                </Button>
                                                                <Button data-edit
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => openDeleteDialog(event)}
                                                                    className="text-red-600 hover:text-red-900 flex items-center gap-1"
                                                                >
                                                                    <Trash2 className="h-4 w-4" />
                                                                    Delete
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </TabsContent>

                        {/* Add/Edit Event Tab */}
                        <TabsContent value="add" className="p-4 md:p-6">
                            <EventForm
                                key={editingEvent?.id ?? 'new'}
                                event={editingEvent}
                                onSaved={handleSaved}
                                onCancel={cancelEdit}
                            />
                        </TabsContent>
                    </Tabs>
                </div>
            </div>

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
                                    <ImagePreview
                                        src={viewEvent.image_url}
                                        alt={viewEvent.name}
                                        size="w-full h-48 object-cover rounded-md"
                                    />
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