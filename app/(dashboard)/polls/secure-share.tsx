"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Copy, Share2, Twitter, Facebook, Mail } from "lucide-react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";

interface SecureShareProps {
  pollId: string;
  pollTitle: string;
}

export default function SecureShare({
  pollId,
  pollTitle,
}: SecureShareProps) {
  const [shareUrl, setShareUrl] = useState("");
  const [showQRCode, setShowQRCode] = useState(false);

  useEffect(() => {
    // Generate the share URL using a relative path for security
    if (typeof window !== 'undefined') {
      // Create a URL object to ensure proper URL construction
      const url = new URL(`/vote/${pollId}`, window.location.origin);
      setShareUrl(url.toString());
    }
  }, [pollId]);

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Link copied to clipboard!");
    } catch (err) {
      toast.error("Failed to copy link");
    }
  };

  const shareOnTwitter = () => {
    if (!validateShareUrl(shareUrl)) {
      toast.error("Invalid share URL");
      return;
    }
    
    const text = encodeURIComponent(`Check out this poll: ${pollTitle}`);
    const url = encodeURIComponent(shareUrl);
    
    // Use a safe window.open approach with noopener and noreferrer
    const newWindow = window.open(
      `https://twitter.com/intent/tweet?text=${text}&url=${url}`,
      "_blank",
      "noopener,noreferrer"
    );
    
    // Additional security check
    if (newWindow) newWindow.opener = null;
  };

  const shareOnFacebook = () => {
    if (!validateShareUrl(shareUrl)) {
      toast.error("Invalid share URL");
      return;
    }
    
    const url = encodeURIComponent(shareUrl);
    
    // Use a safe window.open approach with noopener and noreferrer
    const newWindow = window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      "_blank",
      "noopener,noreferrer"
    );
    
    // Additional security check
    if (newWindow) newWindow.opener = null;
  };

  const shareViaEmail = () => {
    if (!validateShareUrl(shareUrl)) {
      toast.error("Invalid share URL");
      return;
    }
    
    const subject = encodeURIComponent(`Poll: ${pollTitle}`);
    const body = encodeURIComponent(
      `Hi! I'd like to share this poll with you: ${shareUrl}`
    );
    
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };
  
  // Validate that the share URL belongs to our domain
  const validateShareUrl = (url: string): boolean => {
    try {
      const parsedUrl = new URL(url);
      // Check if the URL is from the same origin
      return parsedUrl.origin === window.location.origin;
    } catch (e) {
      return false;
    }
  };

  const toggleQRCode = () => {
    setShowQRCode(!showQRCode);
  };

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Share2 className="h-5 w-5" />
          Share This Poll
        </CardTitle>
        <CardDescription>
          Share your poll with others to gather votes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* URL Display */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Shareable Link
          </label>
          <div className="flex space-x-2">
            <Input
              value={shareUrl}
              readOnly
              className="font-mono text-sm"
              placeholder="Generating link..."
            />
            <Button onClick={copyToClipboard} variant="outline" size="sm">
              <Copy className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* QR Code */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <label className="text-sm font-medium text-gray-700">
              QR Code
            </label>
            <Button onClick={toggleQRCode} variant="ghost" size="sm">
              {showQRCode ? "Hide QR Code" : "Show QR Code"}
            </Button>
          </div>
          {showQRCode && (
            <div className="flex justify-center p-4 bg-white rounded-md">
              <QRCodeSVG value={shareUrl} size={200} />
            </div>
          )}
        </div>

        {/* Social Sharing Buttons */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-700">
            Share on social media
          </label>
          <div className="flex space-x-2">
            <Button
              onClick={shareOnTwitter}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <Twitter className="h-4 w-4" />
              Twitter
            </Button>
            <Button
              onClick={shareOnFacebook}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <Facebook className="h-4 w-4" />
              Facebook
            </Button>
            <Button
              onClick={shareViaEmail}
              variant="outline"
              size="sm"
              className="flex items-center gap-2"
            >
              <Mail className="h-4 w-4" />
              Email
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}