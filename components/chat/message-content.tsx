"use client";

import * as React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBlock } from "@/components/code/code-block";
import { cn } from "@/lib/utils";

interface MessageContentProps {
  content: string;
  isStreaming?: boolean;
}

export function MessageContent({ content, isStreaming }: MessageContentProps) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        // Code blocks
        code({ className, children, ...props }) {
          return (
            <CodeBlock className={className} {...props}>
              {String(children)}
            </CodeBlock>
          );
        },

        // Paragraphs
        p({ children }) {
          return <p className="mb-4 last:mb-0 leading-relaxed">{children}</p>;
        },

        // Headings
        h1({ children }) {
          return (
            <h1 className="text-xl font-semibold mb-3 mt-4">{children}</h1>
          );
        },
        h2({ children }) {
          return (
            <h2 className="text-lg font-semibold mb-2 mt-4">{children}</h2>
          );
        },
        h3({ children }) {
          return (
            <h3 className="text-base font-semibold mb-2 mt-3">{children}</h3>
          );
        },
        h4({ children }) {
          return (
            <h4 className="text-sm font-semibold mb-2 mt-3">{children}</h4>
          );
        },

        // Lists
        ul({ children }) {
          return (
            <ul className="list-disc list-inside mb-4 space-y-1">{children}</ul>
          );
        },
        ol({ children }) {
          return (
            <ol className="list-decimal list-inside mb-4 space-y-1">
              {children}
            </ol>
          );
        },
        li({ children }) {
          return <li className="leading-relaxed">{children}</li>;
        },

        // Links
        a({ children, href }) {
          return (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline underline-offset-2"
            >
              {children}
            </a>
          );
        },

        // Blockquotes
        blockquote({ children }) {
          return (
            <blockquote className="border-l-2 border-primary/30 pl-4 my-4 italic text-muted-foreground">
              {children}
            </blockquote>
          );
        },

        // Horizontal rules
        hr() {
          return <hr className="my-4 border-border" />;
        },

        // Tables
        table({ children }) {
          return (
            <div className="overflow-x-auto my-4">
              <table className="min-w-full border-collapse">
                {children}
              </table>
            </div>
          );
        },
        thead({ children }) {
          return (
            <thead className="bg-muted/50">{children}</thead>
          );
        },
        tbody({ children }) {
          return <tbody>{children}</tbody>;
        },
        tr({ children }) {
          return (
            <tr className="border-b border-border last:border-b-0">
              {children}
            </tr>
          );
        },
        th({ children }) {
          return (
            <th className="px-4 py-2 text-left font-semibold text-sm">{children}</th>
          );
        },
        td({ children }) {
          return (
            <td className="px-4 py-2 text-sm">{children}</td>
          );
        },

        // Task lists
        input({ type, checked }) {
          if (type === "checkbox") {
            return (
              <input
                type="checkbox"
                checked={checked}
                disabled
                className="mr-2 h-4 w-4 rounded border-border"
              />
            );
          }
          return <input type={type} />;
        },

        // Strong and emphasis
        strong({ children }) {
          return <strong className="font-semibold">{children}</strong>;
        },
        em({ children }) {
          return <em className="italic">{children}</em>;
        },
        del({ children }) {
          return <del className="line-through">{children}</del>;
        },
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
