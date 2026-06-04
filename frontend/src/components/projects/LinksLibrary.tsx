import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, ExternalLink, Edit, Trash2, Folder } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import { api } from "@/lib/api";

type LinkItem = {
  id: number;
  title: string;
  url: string;
  category?: string | null;
  description?: string | null;
  createdAt: string;
  projectId?: number | null;
};

type Category = {
  name: string;
  color: string; // tailwind classes for badge
};

export function LinksLibrary() {
  const { toast } = useToast();

  const [links, setLinks] = useState<LinkItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [isCreateLinkOpen, setIsCreateLinkOpen] = useState(false);
  const [isCreateCategoryOpen, setIsCreateCategoryOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editing, setEditing] = useState<LinkItem | null>(null);

  const [newLink, setNewLink] = useState({
    title: "",
    url: "",
    category: "",
    description: "",
  });

  const [newCategory, setNewCategory] = useState<Category>({
    name: "",
    color: "bg-gray-100 text-gray-800",
  });

  // derive categories from links and manual additions
  const derivedCategories = useMemo(() => {
    const base = new Set<string>();
    links.forEach((l) => {
      if (l.category && l.category.trim()) base.add(l.category);
    });
    if (newCategory.name.trim()) base.add(newCategory.name.trim());
    return Array.from(base).sort();
  }, [links, newCategory.name]);

  const categories: Category[] = useMemo(() => {
    const palette = [
      "bg-blue-100 text-blue-800",
      "bg-green-100 text-green-800",
      "bg-purple-100 text-purple-800",
      "bg-orange-100 text-orange-800",
      "bg-red-100 text-red-800",
      "bg-yellow-100 text-yellow-800",
      "bg-pink-100 text-pink-800",
      "bg-gray-100 text-gray-800",
    ];
    return derivedCategories.map((name, i) => ({ name, color: palette[i % palette.length] }));
  }, [derivedCategories]);

  const filteredLinks = useMemo(() => {
    return selectedCategory === "all"
      ? links
      : links.filter((link) => (link.category ?? "") === selectedCategory);
  }, [links, selectedCategory]);

  useEffect(() => {
    const fetchLinks = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await api.get("/links");
        const data: Array<{
          link_id: number;
          title: string;
          url: string;
          description?: string | null;
          category?: string | null;
          created_at: string;
          project_id?: number | null;
        }> = res.data;
        const mapped: LinkItem[] = data.map((l) => ({
          id: l.link_id,
          title: l.title,
          url: l.url,
          description: l.description ?? null,
          category: l.category ?? null,
          createdAt: l.created_at,
          projectId: l.project_id ?? null,
        }));
        setLinks(mapped);
      } catch (e: any) {
        setError(e?.message || "Failed to load links");
      } finally {
        setLoading(false);
      }
    };
    fetchLinks();
  }, []);

  const createLink = async () => {
    if (!newLink.title || !newLink.url) return;
    try {
      const payload = {
        title: newLink.title,
        url: newLink.url,
        category: newLink.category || null,
        description: newLink.description || null,
      };
      const res = await api.post("/links", payload);
      const l = res.data;
      const created: LinkItem = {
        id: l.link_id,
        title: l.title,
        url: l.url,
        description: l.description ?? null,
        category: l.category ?? null,
        createdAt: l.created_at,
        projectId: l.project_id ?? null,
      };
      setLinks((prev) => [created, ...prev]);
      setNewLink({ title: "", url: "", category: "", description: "" });
      setIsCreateLinkOpen(false);
      toast({ title: "Link created", description: created.title });
    } catch (e: any) {
      toast({ title: "Failed to create link", description: e?.message ?? "" });
    }
  };

  const startEdit = (link: LinkItem) => {
    setEditing(link);
    setIsEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editing) return;
    try {
      const payload: any = {
        title: editing.title,
        url: editing.url,
        category: editing.category ?? null,
        description: editing.description ?? null,
      };
      const res = await api.patch(`/links/${editing.id}`, payload);
      const u = res.data;
      setLinks((prev) =>
        prev.map((l) =>
          l.id === editing.id
            ? {
                ...l,
                title: u.title,
                url: u.url,
                category: u.category ?? null,
                description: u.description ?? null,
              }
            : l
        )
      );
      setIsEditOpen(false);
      setEditing(null);
      toast({ title: "Link updated" });
    } catch (e: any) {
      toast({ title: "Update failed", description: e?.message ?? "" });
    }
  };

  const deleteLink = async (linkId: number) => {
    try {
      await api.delete(`/links/${linkId}`);
      setLinks((prev) => prev.filter((l) => l.id !== linkId));
      toast({ title: "Link deleted" });
    } catch (e: any) {
      toast({ title: "Delete failed", description: e?.message ?? "" });
    }
  };

  const openLink = (url: string) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const colorOptions = [
    "bg-gray-100 text-gray-800",
    "bg-blue-100 text-blue-800",
    "bg-green-100 text-green-800",
    "bg-purple-100 text-purple-800",
    "bg-orange-100 text-orange-800",
    "bg-red-100 text-red-800",
    "bg-yellow-100 text-yellow-800",
    "bg-pink-100 text-pink-800",
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Links Library</h2>
        <div className="flex gap-2">
          <Dialog open={isCreateCategoryOpen} onOpenChange={setIsCreateCategoryOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="gap-2">
                <Folder className="h-4 w-4" />
                New Category
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Category</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Category Name</label>
                  <Input
                    value={newCategory.name}
                    onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                    placeholder="e.g., Icons, Tools, Inspiration"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Color</label>
                  <div className="grid grid-cols-4 gap-2">
                    {colorOptions.map((color) => (
                      <button
                        key={color}
                        onClick={() => setNewCategory({ ...newCategory, color })}
                        className={`p-2 rounded text-sm ${color} ${
                          newCategory.color === color ? 'ring-2 ring-primary' : ''
                        }`}
                      >
                        Sample
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setIsCreateCategoryOpen(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button
                    onClick={() => {
                      if (!newCategory.name.trim()) return;
                      setIsCreateCategoryOpen(false);
                      toast({ title: "Category added", description: "Assign it when creating or editing links." });
                    }}
                    className="flex-1"
                  >
                    Create Category
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isCreateLinkOpen} onOpenChange={setIsCreateLinkOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="h-4 w-4" />
                New Link
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Link</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Title</label>
                  <Input
                    value={newLink.title}
                    onChange={(e) => setNewLink({ ...newLink, title: e.target.value })}
                    placeholder="e.g., Figma, Google Fonts"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">URL</label>
                  <Input
                    value={newLink.url}
                    onChange={(e) => setNewLink({ ...newLink, url: e.target.value })}
                    placeholder="https://example.com"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Category</label>
                  <select 
                    className="w-full p-2 border rounded-md"
                    value={newLink.category}
                    onChange={(e) => setNewLink({ ...newLink, category: e.target.value })}
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.name} value={category.name}>{category.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Description (optional)</label>
                  <Input
                    value={newLink.description}
                    onChange={(e) => setNewLink({ ...newLink, description: e.target.value })}
                    placeholder="Brief description of the resource"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button variant="outline" onClick={() => setIsCreateLinkOpen(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button onClick={createLink} className="flex-1" disabled={!newLink.title || !newLink.url}>
                    Add Link
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={selectedCategory === "all" ? "default" : "outline"}
          size="sm"
          onClick={() => setSelectedCategory("all")}
        >
          All Categories
        </Button>
        {categories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.name ? "default" : "outline"}
            size="sm"
            onClick={() => setSelectedCategory(category.name)}
          >
            {category.name}
          </Button>
        ))}
      </div>

      {/* Links Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredLinks.map((link) => {
          const category = categories.find((cat) => cat.name === (link.category ?? ""));
          return (
            <Card key={link.id} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-sm font-medium">{link.title}</CardTitle>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openLink(link.url)}
                      className="h-8 w-8 p-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(link)}
                      className="h-8 w-8 p-0"
                    >
                      <Edit className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteLink(link.id)}
                      className="h-8 w-8 p-0 text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {link.description && (
                  <p className="text-sm text-muted-foreground">{link.description}</p>
                )}
                
                <div className="flex items-center justify-between">
                  {category && (
                    <Badge className={`text-xs ${category.color}`}>{link.category}</Badge>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Added {new Date(link.createdAt).toLocaleDateString()}
                  </p>
                </div>
                
                <Button 
                  onClick={() => openLink(link.url)}
                  className="w-full gap-2"
                  size="sm"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open Link
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredLinks.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">No links found in this category.</p>
          <Button 
            onClick={() => setIsCreateLinkOpen(true)}
            className="mt-4 gap-2"
          >
            <Plus className="h-4 w-4" />
            Add your first link
          </Button>
        </div>
      )}

      {/* Edit dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Link</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Title</label>
                <Input
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  placeholder="Title"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">URL</label>
                <Input
                  value={editing.url}
                  onChange={(e) => setEditing({ ...editing, url: e.target.value })}
                  placeholder="https://example.com"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <select
                  className="w-full p-2 border rounded-md"
                  value={editing.category ?? ""}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  <option value="">Select category</option>
                  {categories.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input
                  value={editing.description ?? ""}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Description"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => setIsEditOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={saveEdit} className="flex-1" disabled={!editing.title || !editing.url}>
                  Save
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
